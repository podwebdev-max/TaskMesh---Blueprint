package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"time"
)

type localWorkspace struct {
	rootPath string
}

type localWorkspaceState struct {
	DeviceID           string    `json:"deviceId"`
	ConnectorVersion   string    `json:"connectorVersion,omitempty"`
	BackendURL         string    `json:"backendUrl,omitempty"`
	DeviceName         string    `json:"deviceName,omitempty"`
	Platform           string    `json:"platform,omitempty"`
	Architecture       string    `json:"architecture,omitempty"`
	LastHeartbeatAt    time.Time `json:"lastHeartbeatAt,omitempty"`
	LastActionPollAt   time.Time `json:"lastActionPollAt,omitempty"`
	LastWorkspaceWrite time.Time `json:"lastWorkspaceWriteAt,omitempty"`
}

type localActionRecord struct {
	ID            string    `json:"id"`
	RunID         string    `json:"runId"`
	ToolCallID    string    `json:"toolCallId"`
	ToolName      string    `json:"toolName"`
	Status        string    `json:"status"`
	OutputSummary string    `json:"outputSummary,omitempty"`
	RawOutput     string    `json:"rawOutput,omitempty"`
	OccurredAt    time.Time `json:"occurredAt"`
}

type activitySnapshot struct {
	GeneratedAt   time.Time           `json:"generatedAt"`
	RecentActions []localActionRecord `json:"recentActions"`
}

type dashboardSnapshot struct {
	GeneratedAt      time.Time  `json:"generatedAt"`
	Connected        bool       `json:"connected"`
	DeviceID         string     `json:"deviceId,omitempty"`
	DeviceName       string     `json:"deviceName,omitempty"`
	ConnectorVersion string     `json:"connectorVersion,omitempty"`
	Platform         string     `json:"platform,omitempty"`
	Architecture     string     `json:"architecture,omitempty"`
	LastHeartbeatAt  *time.Time `json:"lastHeartbeatAt,omitempty"`
	LastActionAt     *time.Time `json:"lastActionAt,omitempty"`
	LastActionStatus string     `json:"lastActionStatus,omitempty"`
	LastActionTool   string     `json:"lastActionTool,omitempty"`
	LastActionSummary string    `json:"lastActionSummary,omitempty"`
}

func newLocalWorkspace(statePath string) *localWorkspace {
	baseDir := filepath.Dir(statePath)
	return &localWorkspace{
		rootPath: filepath.Join(baseDir, "workspace"),
	}
}

func (w *localWorkspace) ensure() error {
	dirs := []string{
		w.rootPath,
		filepath.Join(w.rootPath, "snapshots"),
		filepath.Join(w.rootPath, "activity"),
		filepath.Join(w.rootPath, "artifacts"),
		filepath.Join(w.rootPath, "logs"),
	}
	for _, dir := range dirs {
		if err := os.MkdirAll(dir, 0o700); err != nil {
			return err
		}
	}
	return nil
}

func (w *localWorkspace) statePath() string {
	return filepath.Join(w.rootPath, "workspace-state.json")
}

func (w *localWorkspace) activityLogPath() string {
	return filepath.Join(w.rootPath, "activity", "actions.jsonl")
}

func (w *localWorkspace) dashboardSnapshotPath() string {
	return filepath.Join(w.rootPath, "snapshots", "dashboard.json")
}

func (w *localWorkspace) activitySnapshotPath() string {
	return filepath.Join(w.rootPath, "snapshots", "activity.json")
}

func (w *localWorkspace) loadState() localWorkspaceState {
	var state localWorkspaceState
	raw, err := os.ReadFile(w.statePath())
	if err != nil {
		return state
	}
	if json.Unmarshal(raw, &state) != nil {
		return localWorkspaceState{}
	}
	return state
}

func (w *localWorkspace) saveState(state localWorkspaceState) error {
	state.LastWorkspaceWrite = time.Now()
	return writeJSONAtomic(w.statePath(), state)
}

func (w *localWorkspace) initializeDeviceState(backendURL, deviceName string, cred savedCredentials) error {
	if err := w.ensure(); err != nil {
		return err
	}
	state := w.loadState()
	state.DeviceID = cred.DeviceID
	state.ConnectorVersion = cred.ConnectorVersion
	state.BackendURL = backendURL
	state.DeviceName = deviceName
	state.Platform = runtime.GOOS
	state.Architecture = runtime.GOARCH
	if err := w.saveState(state); err != nil {
		return err
	}
	if err := w.writeActivitySnapshot(); err != nil {
		return err
	}
	return w.writeDashboardSnapshot()
}

func (w *localWorkspace) markHeartbeat() error {
	state := w.loadState()
	now := time.Now()
	state.LastHeartbeatAt = now
	if err := w.saveState(state); err != nil {
		return err
	}
	return w.writeDashboardSnapshot()
}

func (w *localWorkspace) markActionPoll() error {
	state := w.loadState()
	state.LastActionPollAt = time.Now()
	return w.saveState(state)
}

func (w *localWorkspace) recordAction(record localActionRecord) error {
	if err := w.ensure(); err != nil {
		return err
	}
	f, err := os.OpenFile(w.activityLogPath(), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o600)
	if err != nil {
		return err
	}
	defer f.Close()

	encoded, err := json.Marshal(record)
	if err != nil {
		return err
	}
	if _, err := f.Write(append(encoded, '\n')); err != nil {
		return err
	}
	if err := w.writeActivitySnapshot(); err != nil {
		return err
	}
	return w.writeDashboardSnapshot()
}

func (w *localWorkspace) loadRecentActions(limit int) []localActionRecord {
	raw, err := os.ReadFile(w.activityLogPath())
	if err != nil || len(raw) == 0 {
		return []localActionRecord{}
	}
	lines := bytesSplitLines(raw)
	results := make([]localActionRecord, 0, limit)
	for i := len(lines) - 1; i >= 0 && len(results) < limit; i-- {
		line := lines[i]
		if len(line) == 0 {
			continue
		}
		var rec localActionRecord
		if json.Unmarshal(line, &rec) == nil {
			results = append(results, rec)
		}
	}
	return results
}

func (w *localWorkspace) writeActivitySnapshot() error {
	snapshot := activitySnapshot{
		GeneratedAt:   time.Now(),
		RecentActions: w.loadRecentActions(20),
	}
	return writeJSONAtomic(w.activitySnapshotPath(), snapshot)
}

func (w *localWorkspace) writeDashboardSnapshot() error {
	state := w.loadState()
	recent := w.loadRecentActions(1)
	snapshot := dashboardSnapshot{
		GeneratedAt:      time.Now(),
		Connected:        state.DeviceID != "",
		DeviceID:         state.DeviceID,
		DeviceName:       state.DeviceName,
		ConnectorVersion: state.ConnectorVersion,
		Platform:         state.Platform,
		Architecture:     state.Architecture,
	}
	if !state.LastHeartbeatAt.IsZero() {
		t := state.LastHeartbeatAt
		snapshot.LastHeartbeatAt = &t
	}
	if len(recent) > 0 {
		last := recent[0]
		t := last.OccurredAt
		snapshot.LastActionAt = &t
		snapshot.LastActionStatus = last.Status
		snapshot.LastActionTool = last.ToolName
		snapshot.LastActionSummary = last.OutputSummary
	}
	return writeJSONAtomic(w.dashboardSnapshotPath(), snapshot)
}

func writeJSONAtomic(path string, value any) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	raw, err := json.MarshalIndent(value, "", "  ")
	if err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

func bytesSplitLines(raw []byte) [][]byte {
	lines := make([][]byte, 0)
	start := 0
	for i, b := range raw {
		if b == '\n' {
			lines = append(lines, append([]byte(nil), raw[start:i]...))
			start = i + 1
		}
	}
	if start < len(raw) {
		lines = append(lines, append([]byte(nil), raw[start:]...))
	}
	return lines
}

