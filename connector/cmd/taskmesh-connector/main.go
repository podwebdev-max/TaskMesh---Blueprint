package main

import (
	"context"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"time"
)

type registerRequest struct {
	PairingCode      string `json:"pairingCode"`
	ExistingDeviceID string `json:"existingDeviceId,omitempty"`
	DeviceName       string `json:"deviceName,omitempty"`
	Platform         string `json:"platform,omitempty"`
	OSVersion        string `json:"osVersion,omitempty"`
	Architecture     string `json:"architecture,omitempty"`
	ConnectorVersion string `json:"connectorVersion,omitempty"`
}

type registerResponse struct {
	DeviceID     string `json:"deviceId"`
	DeviceSecret string `json:"deviceSecret"`
	Error        string `json:"error,omitempty"`
}

type heartbeatRequest struct {
	DeviceID         string   `json:"deviceId"`
	DeviceSecret     string   `json:"deviceSecret"`
	ConnectorVersion string   `json:"connectorVersion,omitempty"`
	Platform         string   `json:"platform,omitempty"`
	Architecture     string   `json:"architecture,omitempty"`
	SupportedTools   []string `json:"supportedTools,omitempty"`
}

type heartbeatResponse struct {
	OK    bool   `json:"ok"`
	Error string `json:"error,omitempty"`
}

type actionPollResponse struct {
	Action *connectorAction `json:"action"`
}

type connectorAction struct {
	ToolCallID string          `json:"toolCallId"`
	RunID      string          `json:"runId"`
	ToolName   string          `json:"toolName"`
	Args       json.RawMessage `json:"args"`
}

type listApprovedFilesArgs struct {
	RequestedScopes []string `json:"requestedScopes"`
	ApprovedScopes  []string `json:"approvedScopes"`
	Prompt          string   `json:"prompt"`
}

type readLatestTextFileArgs struct {
	RequestedScopes []string `json:"requestedScopes"`
	ApprovedScopes  []string `json:"approvedScopes"`
	Prompt          string   `json:"prompt"`
}

type readSpecificTextFileArgs struct {
	RequestedScopes   []string `json:"requestedScopes"`
	ApprovedScopes    []string `json:"approvedScopes"`
	RequestedFileName string   `json:"requestedFileName"`
	Prompt            string   `json:"prompt"`
}

type shellCommandArgs struct {
	Command          string `json:"command"`
	Reasoning        string `json:"reasoning"`
	WorkingDirectory string `json:"workingDirectory"`
	TimeoutSeconds   int    `json:"timeoutSeconds"`
}

type writeTextFileArgs struct {
	Prompt            string   `json:"prompt"`
	DeviceID          string   `json:"deviceId"`
	RequestedScopes   []string `json:"requestedScopes"`
	RequestedFileName string   `json:"requestedFileName"`
	Content           string   `json:"content"`
}

type appendTextFileArgs struct {
	Prompt            string   `json:"prompt"`
	DeviceID          string   `json:"deviceId"`
	RequestedScopes   []string `json:"requestedScopes"`
	RequestedFileName string   `json:"requestedFileName"`
	Content           string   `json:"content"`
}

type replaceTextFileArgs struct {
	Prompt            string   `json:"prompt"`
	DeviceID          string   `json:"deviceId"`
	RequestedScopes   []string `json:"requestedScopes"`
	RequestedFileName string   `json:"requestedFileName"`
	Content           string   `json:"content"`
}

type browserStartRequest struct {
	DeviceName       string `json:"deviceName,omitempty"`
	Platform         string `json:"platform,omitempty"`
	OSVersion        string `json:"osVersion,omitempty"`
	Architecture     string `json:"architecture,omitempty"`
	ConnectorVersion string `json:"connectorVersion,omitempty"`
}

type browserStartResponse struct {
	Token     string `json:"token"`
	ExpiresAt string `json:"expiresAt"`
	ApproveURL string `json:"approveUrl"`
}

type browserStatusResponse struct {
	Status        string  `json:"status"`
	IssuedDeviceID *string `json:"issuedDeviceId"`
}

type browserClaimResponse struct {
	DeviceID     string `json:"deviceId"`
	DeviceSecret string `json:"deviceSecret"`
	Error        string `json:"error,omitempty"`
}

func envOr(key, fallback string) string {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return fallback
	}
	return v
}

func postJSON(url string, body any, out any) error {
	b, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(b))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()

	raw, _ := io.ReadAll(res.Body)
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		if len(raw) > 0 {
			return fmt.Errorf("http %d: %s", res.StatusCode, strings.TrimSpace(string(raw)))
		}
		return fmt.Errorf("http %d", res.StatusCode)
	}
	if out == nil {
		return nil
	}
	if err := json.NewDecoder(bytes.NewReader(raw)).Decode(out); err != nil {
		return err
	}
	return nil
}

func getJSON(url string, out any) error {
	client := &http.Client{Timeout: 15 * time.Second}
	res, err := client.Get(url)
	if err != nil {
		return err
	}
	defer res.Body.Close()

	raw, _ := io.ReadAll(res.Body)
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		if len(raw) > 0 {
			return fmt.Errorf("http %d: %s", res.StatusCode, strings.TrimSpace(string(raw)))
		}
		return fmt.Errorf("http %d", res.StatusCode)
	}
	if out == nil {
		return nil
	}
	return json.NewDecoder(bytes.NewReader(raw)).Decode(out)
}

func tryOpenBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", url)
	case "linux":
		cmd = exec.Command("xdg-open", url)
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	default:
		return
	}
	_ = cmd.Start()
}

func pairViaBrowser(backendURL, deviceName, connectorVersion string) (deviceID, deviceSecret string, err error) {
	startURL := backendURL + "/api/pairing/browser/start"
	var startRes browserStartResponse
	err = postJSON(startURL, browserStartRequest{
		DeviceName:       deviceName,
		Platform:         runtime.GOOS,
		Architecture:     runtime.GOARCH,
		ConnectorVersion: connectorVersion,
	}, &startRes)
	if err != nil {
		return "", "", err
	}
	if startRes.Token == "" || startRes.ApproveURL == "" {
		return "", "", fmt.Errorf("invalid start response")
	}

	approveFullURL := startRes.ApproveURL
	if strings.HasPrefix(approveFullURL, "/") {
		approveFullURL = backendURL + approveFullURL
	}

	fmt.Println("approve this device in your browser:")
	fmt.Println(approveFullURL)
	tryOpenBrowser(approveFullURL)

	statusURL := backendURL + "/api/pairing/browser/status?token=" + startRes.Token
	claimURL := backendURL + "/api/pairing/browser/claim"
	deadline := time.Now().Add(10 * time.Minute)
	for time.Now().Before(deadline) {
		var st browserStatusResponse
		if err := getJSON(statusURL, &st); err != nil {
			time.Sleep(1 * time.Second)
			continue
		}
		if st.Status == "approved" {
			var claim browserClaimResponse
			if err := postJSON(claimURL, map[string]string{"token": startRes.Token}, &claim); err != nil {
				return "", "", err
			}
			if claim.DeviceID == "" || claim.DeviceSecret == "" {
				if claim.Error != "" {
					return "", "", fmt.Errorf("claim failed: %s", claim.Error)
				}
				return "", "", fmt.Errorf("claim failed: missing credentials")
			}
			return claim.DeviceID, claim.DeviceSecret, nil
		}
		if st.Status == "expired" || st.Status == "rejected" {
			return "", "", fmt.Errorf("pairing %s", st.Status)
		}
		time.Sleep(1 * time.Second)
	}
	return "", "", fmt.Errorf("timed out waiting for approval")
}

type savedCredentials struct {
	DeviceID         string `json:"deviceId"`
	DeviceSecret     string `json:"deviceSecret"`
	ConnectorVersion string `json:"connectorVersion,omitempty"`
}

func defaultStatePath() string {
	if p := strings.TrimSpace(os.Getenv("STATE_PATH")); p != "" {
		return p
	}
	home, err := os.UserHomeDir()
	if err != nil || home == "" {
		return filepath.Join(".", "taskmesh-credentials.json")
	}
	switch runtime.GOOS {
	case "darwin":
		return filepath.Join(home, "Library", "Application Support", "TaskMesh", "credentials.json")
	case "linux":
		return filepath.Join(home, ".local", "share", "taskmesh", "credentials.json")
	case "windows":
		return filepath.Join(home, "AppData", "Roaming", "TaskMesh", "credentials.json")
	default:
		return filepath.Join(home, ".taskmesh", "credentials.json")
	}
}

func loadCredentials(path string) (savedCredentials, bool) {
	b, err := os.ReadFile(path)
	if err != nil {
		return savedCredentials{}, false
	}
	var s savedCredentials
	if json.Unmarshal(b, &s) != nil || s.DeviceID == "" || s.DeviceSecret == "" {
		return savedCredentials{}, false
	}
	return s, true
}

func saveCredentials(path string, s savedCredentials) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	b, err := json.MarshalIndent(s, "", "  ")
	if err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

func listApprovedScopeEntries(scopes []string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	type scopeResult struct {
		Scope       string   `json:"scope"`
		AbsolutePath string   `json:"absolutePath"`
		TopEntries  []string `json:"topEntries"`
		TotalEntries int      `json:"totalEntries"`
	}

	results := make([]scopeResult, 0, len(scopes))
	textParts := make([]string, 0, len(scopes)+2)
	textParts = append(textParts, "I checked the approved folders on your connected computer.")

	for _, scope := range scopes {
		dirPath := filepath.Join(home, scope)
		entries, readErr := os.ReadDir(dirPath)
		if readErr != nil {
			results = append(results, scopeResult{
				Scope:        scope,
				AbsolutePath: dirPath,
				TopEntries:   []string{},
				TotalEntries: 0,
			})
			textParts = append(textParts, fmt.Sprintf("%s: no visible entries right now.", scope))
			continue
		}

		names := make([]string, 0, len(entries))
		for _, entry := range entries {
			prefix := "[file]"
			if entry.IsDir() {
				prefix = "[dir]"
			}
			names = append(names, fmt.Sprintf("%s %s", prefix, entry.Name()))
		}
		sort.Strings(names)

		topEntries := names
		if len(topEntries) > 12 {
			topEntries = topEntries[:12]
		}

		results = append(results, scopeResult{
			Scope:        scope,
			AbsolutePath: dirPath,
			TopEntries:   topEntries,
			TotalEntries: len(entries),
		})

		if len(topEntries) > 0 {
			textParts = append(textParts, fmt.Sprintf("%s: %s", scope, strings.Join(topEntries, ", ")))
		} else {
			textParts = append(textParts, fmt.Sprintf("%s: no visible entries right now.", scope))
		}
	}

	raw, err := json.Marshal(results)
	if err != nil {
		return "", "", err
	}

	return strings.Join(textParts, "\n\n"), string(raw), nil
}

func readLatestTextFile(scopes []string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	type fileCandidate struct {
		scope   string
		path    string
		modTime time.Time
	}

	var latest *fileCandidate
	allowedExt := map[string]bool{
		".txt":  true,
		".md":   true,
		".mdx":  true,
		".json": true,
		".csv":  true,
	}

	for _, scope := range scopes {
		dirPath := filepath.Join(home, scope)
		entries, readErr := os.ReadDir(dirPath)
		if readErr != nil {
			continue
		}

		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}

			ext := strings.ToLower(filepath.Ext(entry.Name()))
			if !allowedExt[ext] {
				continue
			}

			info, statErr := entry.Info()
			if statErr != nil {
				continue
			}

			candidate := &fileCandidate{
				scope:   scope,
				path:    filepath.Join(dirPath, entry.Name()),
				modTime: info.ModTime(),
			}

			if latest == nil || candidate.modTime.After(latest.modTime) {
				latest = candidate
			}
		}
	}

	if latest == nil {
		return "I could not find a recent text file in the approved folders on your connected computer.", "", nil
	}

	raw, err := os.ReadFile(latest.path)
	if err != nil {
		return "", "", err
	}

	content := string(raw)
	if len(content) > 2000 {
		content = content[:2000] + "\n\n[truncated]"
	}

	fileName := filepath.Base(latest.path)
	assistantText := strings.Join([]string{
		fmt.Sprintf("I read the latest text file I found in %s.", latest.scope),
		fmt.Sprintf("File: %s", fileName),
		fmt.Sprintf("Path: %s", latest.path),
		"```text",
		content,
		"```",
	}, "\n\n")

	return assistantText, strconv.Quote(latest.path), nil
}

func readSpecificTextFile(scopes []string, fileName string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	for _, scope := range scopes {
		candidatePath := filepath.Join(home, scope, fileName)
		info, statErr := os.Stat(candidatePath)
		if statErr != nil || info.IsDir() {
			continue
		}

		raw, readErr := os.ReadFile(candidatePath)
		if readErr != nil {
			return "", "", readErr
		}

		content := string(raw)
		if len(content) > 2000 {
			content = content[:2000] + "\n\n[truncated]"
		}

		assistantText := strings.Join([]string{
			fmt.Sprintf("I read `%s` from %s on your connected computer.", fileName, scope),
			fmt.Sprintf("File: %s", fileName),
			fmt.Sprintf("Path: %s", candidatePath),
			"```text",
			content,
			"```",
		}, "\n\n")

		return assistantText, strconv.Quote(candidatePath), nil
	}

	return fmt.Sprintf("I could not find `%s` inside the approved folders on your connected computer.", fileName), "", nil
}

func writeSpecificTextFile(scopes []string, fileName string, content string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	if len(scopes) == 0 {
		return "", "", fmt.Errorf("no approved scope provided")
	}

	targetDir := filepath.Join(home, scopes[0])
	if err := os.MkdirAll(targetDir, 0o755); err != nil {
		return "", "", err
	}

	targetPath := filepath.Join(targetDir, fileName)
	if err := os.WriteFile(targetPath, []byte(content), 0o644); err != nil {
		return "", "", err
	}

	assistantText := strings.Join([]string{
		fmt.Sprintf("I created `%s` in %s on your connected computer.", fileName, scopes[0]),
		fmt.Sprintf("File: %s", fileName),
		fmt.Sprintf("Path: %s", targetPath),
		"```text",
		content,
		"```",
	}, "\n\n")

	return assistantText, strconv.Quote(targetPath), nil
}

func appendSpecificTextFile(scopes []string, fileName string, content string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	if len(scopes) == 0 {
		return "", "", fmt.Errorf("no approved scope provided")
	}

	targetPath := filepath.Join(home, scopes[0], fileName)
	if _, err := os.Stat(targetPath); err != nil {
		return "", "", fmt.Errorf("target file not found in approved folder")
	}

	file, err := os.OpenFile(targetPath, os.O_APPEND|os.O_WRONLY, 0)
	if err != nil {
		return "", "", err
	}
	defer file.Close()

	if _, err := file.WriteString("\n" + content); err != nil {
		return "", "", err
	}

	assistantText := strings.Join([]string{
		fmt.Sprintf("I appended to `%s` in %s on your connected computer.", fileName, scopes[0]),
		fmt.Sprintf("File: %s", fileName),
		fmt.Sprintf("Path: %s", targetPath),
		"```text",
		content,
		"```",
	}, "\n\n")

	return assistantText, strconv.Quote(targetPath), nil
}

func replaceSpecificTextFile(scopes []string, fileName string, content string) (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	if len(scopes) == 0 {
		return "", "", fmt.Errorf("no approved scope provided")
	}

	targetPath := filepath.Join(home, scopes[0], fileName)
	if _, err := os.Stat(targetPath); err != nil {
		return "", "", fmt.Errorf("target file not found in approved folder")
	}

	if err := os.WriteFile(targetPath, []byte(content), 0o644); err != nil {
		return "", "", err
	}

	assistantText := strings.Join([]string{
		fmt.Sprintf("I replaced the contents of `%s` in %s on your connected computer.", fileName, scopes[0]),
		fmt.Sprintf("File: %s", fileName),
		fmt.Sprintf("Path: %s", targetPath),
		"```text",
		content,
		"```",
	}, "\n\n")

	return assistantText, strconv.Quote(targetPath), nil
}

func summarizeHomeDirectory() (string, string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", "", err
	}

	entries, err := os.ReadDir(home)
	if err != nil {
		return "", "", err
	}

	names := make([]string, 0, len(entries))
	for _, entry := range entries {
		prefix := "[file]"
		if entry.IsDir() {
			prefix = "[dir]"
		}
		names = append(names, fmt.Sprintf("%s %s", prefix, entry.Name()))
	}
	sort.Strings(names)
	if len(names) > 15 {
		names = names[:15]
	}

	assistantText := strings.Join([]string{
		"I inspected the top level of your home folder on the connected computer.",
		fmt.Sprintf("Home: %s", home),
		fmt.Sprintf("Visible entries: %s", strings.Join(names, ", ")),
	}, "\n\n")

	return assistantText, home, nil
}

func runShellCommand(args shellCommandArgs) (string, string, error) {
	commandText := strings.TrimSpace(args.Command)
	if commandText == "" {
		return "", "", fmt.Errorf("empty shell command")
	}

	timeoutSeconds := args.TimeoutSeconds
	if timeoutSeconds <= 0 || timeoutSeconds > 120 {
		timeoutSeconds = 30
	}

	ctx, cancel := context.WithTimeout(context.Background(), time.Duration(timeoutSeconds)*time.Second)
	defer cancel()

	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.CommandContext(ctx, "cmd", "/C", commandText)
	default:
		cmd = exec.CommandContext(ctx, "sh", "-lc", commandText)
	}

	if args.WorkingDirectory != "" {
		cmd.Dir = args.WorkingDirectory
	}

	output, err := cmd.CombinedOutput()
	rawOutput := strings.TrimSpace(string(output))
	if rawOutput == "" {
		rawOutput = "(no output)"
	}

	if ctx.Err() == context.DeadlineExceeded {
		return "", rawOutput, fmt.Errorf("shell command timed out after %d seconds", timeoutSeconds)
	}

	if err != nil {
		return "", rawOutput, fmt.Errorf("shell command failed: %w", err)
	}

	assistantText := strings.Join([]string{
		"I ran the requested shell command on your connected computer.",
		fmt.Sprintf("Command: %s", commandText),
		fmt.Sprintf("Result:\n%s", rawOutput),
	}, "\n\n")

	return assistantText, rawOutput, nil
}

func pollAndRunActions(backendURL string, cred savedCredentials, workspace *localWorkspace) {
	nextURL := backendURL + "/api/connector/actions/next"
	completeURL := backendURL + "/api/connector/actions/complete"
	if workspace != nil {
		_ = workspace.markActionPoll()
	}

	var pollRes actionPollResponse
	err := postJSON(nextURL, map[string]string{
		"deviceId":     cred.DeviceID,
		"deviceSecret": cred.DeviceSecret,
	}, &pollRes)
	if err != nil || pollRes.Action == nil {
		return
	}

	action := pollRes.Action
	switch action.ToolName {
	case "list_approved_files":
		var args listApprovedFilesArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := listApprovedScopeEntries(args.RequestedScopes)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Listed approved folders: %s", strings.Join(args.RequestedScopes, ", ")),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Listed approved folders: %s", strings.Join(args.RequestedScopes, ", ")), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "read_latest_text_file":
		var args readLatestTextFileArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := readLatestTextFile(args.RequestedScopes)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Read latest text file from: %s", strings.Join(args.RequestedScopes, ", ")),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Read latest text file from: %s", strings.Join(args.RequestedScopes, ", ")), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "read_specific_text_file":
		var args readSpecificTextFileArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := readSpecificTextFile(args.RequestedScopes, args.RequestedFileName)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Tried reading specific file: %s", args.RequestedFileName),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Tried reading specific file: %s", args.RequestedFileName), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "write_text_file":
		var args writeTextFileArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := writeSpecificTextFile(
			args.RequestedScopes,
			args.RequestedFileName,
			args.Content,
		)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Created file: %s", args.RequestedFileName),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Created file: %s", args.RequestedFileName), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "append_text_file":
		var args appendTextFileArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := appendSpecificTextFile(
			args.RequestedScopes,
			args.RequestedFileName,
			args.Content,
		)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Appended file: %s", args.RequestedFileName),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Appended file: %s", args.RequestedFileName), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "replace_text_file":
		var args replaceTextFileArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := replaceSpecificTextFile(
			args.RequestedScopes,
			args.RequestedFileName,
			args.Content,
		)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Replaced file: %s", args.RequestedFileName),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Replaced file: %s", args.RequestedFileName), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	case "shell_command":
		var args shellCommandArgs
		if err := json.Unmarshal(action.Args, &args); err != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": "Invalid connector action arguments.",
			}, nil)
			return
		}

		assistantText, rawOutput, execErr := runShellCommand(args)
		if execErr != nil {
			_ = postJSON(completeURL, map[string]any{
				"deviceId":     cred.DeviceID,
				"deviceSecret": cred.DeviceSecret,
				"toolCallId":   action.ToolCallID,
				"runId":        action.RunID,
				"success":      false,
				"errorSummary": execErr.Error(),
			}, nil)
			return
		}

		_ = postJSON(completeURL, map[string]any{
			"deviceId":      cred.DeviceID,
			"deviceSecret":  cred.DeviceSecret,
			"toolCallId":    action.ToolCallID,
			"runId":         action.RunID,
			"success":       true,
			"outputSummary": fmt.Sprintf("Ran shell command: %s", args.Command),
			"rawOutputRef":  rawOutput,
			"assistantText": assistantText,
		}, nil)
		if workspace != nil {
			_ = workspace.recordAction(localActionRecord{ID: action.ToolCallID, RunID: action.RunID, ToolCallID: action.ToolCallID, ToolName: action.ToolName, Status: "completed", OutputSummary: fmt.Sprintf("Ran shell command: %s", args.Command), RawOutput: rawOutput, OccurredAt: time.Now()})
		}
	default:
		_ = postJSON(completeURL, map[string]any{
			"deviceId":     cred.DeviceID,
			"deviceSecret": cred.DeviceSecret,
			"toolCallId":   action.ToolCallID,
			"runId":        action.RunID,
			"success":      false,
			"errorSummary": fmt.Sprintf("Unsupported tool: %s", action.ToolName),
		}, nil)
	}
}

func runHeartbeats(backendURL string, cred savedCredentials, workspace *localWorkspace) {
	hbURL := backendURL + "/api/connector/heartbeat"
	fmt.Println("sending heartbeats to:", hbURL)
	supportedTools := []string{
		"list_approved_files",
		"read_latest_text_file",
		"read_specific_text_file",
		"write_text_file",
		"append_text_file",
		"replace_text_file",
		"shell_command",
	}

	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for {
		var hbRes heartbeatResponse
		hbErr := postJSON(hbURL, heartbeatRequest{
			DeviceID:         cred.DeviceID,
			DeviceSecret:     cred.DeviceSecret,
			ConnectorVersion: cred.ConnectorVersion,
			Platform:         runtime.GOOS,
			Architecture:     runtime.GOARCH,
			SupportedTools:   supportedTools,
		}, &hbRes)
		if hbErr != nil {
			fmt.Fprintln(os.Stderr, "heartbeat error:", hbErr)
		} else if !hbRes.OK {
			if hbRes.Error != "" {
				fmt.Fprintln(os.Stderr, "heartbeat rejected:", hbRes.Error)
			} else {
				fmt.Fprintln(os.Stderr, "heartbeat rejected")
			}
		} else {
			fmt.Println("heartbeat ok:", time.Now().Format(time.RFC3339))
			if workspace != nil {
				_ = workspace.markHeartbeat()
			}
		}
		pollAndRunActions(backendURL, cred, workspace)
		<-ticker.C
	}
}

func main() {
	backendURL := strings.TrimRight(envOr("BACKEND_URL", "http://localhost:3000"), "/")
	mode := strings.ToLower(envOr("PAIRING_MODE", "code"))
	statePath := defaultStatePath()
	workspace := newLocalWorkspace(statePath)

	deviceName := envOr("DEVICE_NAME", "")
	if deviceName == "" {
		host, _ := os.Hostname()
		deviceName = host
	}

	connectorVersion := envOr("CONNECTOR_VERSION", "0.1.0-dev")

	regURL := backendURL + "/api/connector/register"

	if envOr("FORCE_PAIRING", "") != "1" {
		if s, ok := loadCredentials(statePath); ok {
			fmt.Println("using saved credentials:", statePath)
			fmt.Println("device:", s.DeviceID)
			if workspace != nil {
				_ = workspace.initializeDeviceState(backendURL, deviceName, s)
			}
			runHeartbeats(backendURL, s, workspace)
			return
		}
	}

	var regRes registerResponse
	if mode == "browser" {
		issuedDeviceID, issuedSecret, pairErr := pairViaBrowser(backendURL, deviceName, connectorVersion)
		if pairErr != nil {
			fmt.Fprintln(os.Stderr, "browser pairing failed:", pairErr)
			os.Exit(1)
		}
		regRes.DeviceID = issuedDeviceID
		regRes.DeviceSecret = issuedSecret
		fmt.Println("paired device (browser):", regRes.DeviceID)
	} else {
		pairingCode := envOr("PAIRING_CODE", "")
		if pairingCode == "" {
			fmt.Fprintln(os.Stderr, "PAIRING_CODE is required (get it from /onboarding)")
			os.Exit(2)
		}

		err := postJSON(regURL, registerRequest{
			PairingCode:      pairingCode,
			ExistingDeviceID: envOr("EXISTING_DEVICE_ID", ""),
			DeviceName:       deviceName,
			Platform:         runtime.GOOS,
			Architecture:     runtime.GOARCH,
			ConnectorVersion: connectorVersion,
		}, &regRes)
		if err != nil {
			fmt.Fprintln(os.Stderr, "register failed:", err)
			os.Exit(1)
		}
		if regRes.DeviceID == "" || regRes.DeviceSecret == "" {
			if regRes.Error != "" {
				fmt.Fprintln(os.Stderr, "register failed:", regRes.Error)
			} else {
				fmt.Fprintln(os.Stderr, "register failed: missing device credentials")
			}
			os.Exit(1)
		}

		fmt.Println("paired device:", regRes.DeviceID)
	}

	if err := saveCredentials(statePath, savedCredentials{
		DeviceID:         regRes.DeviceID,
		DeviceSecret:     regRes.DeviceSecret,
		ConnectorVersion: connectorVersion,
	}); err != nil {
		fmt.Fprintln(os.Stderr, "warning: could not save credentials:", err)
	} else {
		fmt.Println("saved credentials:", statePath)
	}

	cred := savedCredentials{
		DeviceID:         regRes.DeviceID,
		DeviceSecret:     regRes.DeviceSecret,
		ConnectorVersion: connectorVersion,
	}
	if workspace != nil {
		_ = workspace.initializeDeviceState(backendURL, deviceName, cred)
	}
	runHeartbeats(backendURL, cred, workspace)
}

