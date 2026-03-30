package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

type registerRequest struct {
	PairingCode      string `json:"pairingCode"`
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
	DeviceID     string `json:"deviceId"`
	DeviceSecret string `json:"deviceSecret"`
}

type heartbeatResponse struct {
	OK    bool   `json:"ok"`
	Error string `json:"error,omitempty"`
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
	DeviceID     string `json:"deviceId"`
	DeviceSecret string `json:"deviceSecret"`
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

func runHeartbeats(backendURL string, cred savedCredentials) {
	hbURL := backendURL + "/api/connector/heartbeat"
	fmt.Println("sending heartbeats to:", hbURL)

	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for {
		var hbRes heartbeatResponse
		hbErr := postJSON(hbURL, heartbeatRequest{
			DeviceID:     cred.DeviceID,
			DeviceSecret: cred.DeviceSecret,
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
		}
		<-ticker.C
	}
}

func main() {
	backendURL := strings.TrimRight(envOr("BACKEND_URL", "http://localhost:3000"), "/")
	mode := strings.ToLower(envOr("PAIRING_MODE", "code"))
	statePath := defaultStatePath()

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
			runHeartbeats(backendURL, s)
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
		DeviceID:     regRes.DeviceID,
		DeviceSecret: regRes.DeviceSecret,
	}); err != nil {
		fmt.Fprintln(os.Stderr, "warning: could not save credentials:", err)
	} else {
		fmt.Println("saved credentials:", statePath)
	}

	runHeartbeats(backendURL, savedCredentials{
		DeviceID:     regRes.DeviceID,
		DeviceSecret: regRes.DeviceSecret,
	})
}

