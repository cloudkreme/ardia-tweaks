using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ArdiaOverlay
{
    static class Native
    {
        public const int WM_HOTKEY = 0x0312;
        public const int WM_NCLBUTTONDOWN = 0x00A1;
        public const int HTCAPTION = 2;
        public const int HTLEFT = 10;
        public const int HTRIGHT = 11;
        public const int HTTOP = 12;
        public const int HTTOPLEFT = 13;
        public const int HTTOPRIGHT = 14;
        public const int HTBOTTOM = 15;
        public const int HTBOTTOMLEFT = 16;
        public const int HTBOTTOMRIGHT = 17;

        public const uint MOD_ALT = 0x0001;
        public const uint MOD_CONTROL = 0x0002;
        public const uint MOD_SHIFT = 0x0004;
        public const uint MOD_WIN = 0x0008;
        public const uint MOD_NOREPEAT = 0x4000;

        public const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
        public const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
        public const int DWMWA_BORDER_COLOR = 34;
        public const int DWMWCP_ROUND = 2;

        [DllImport("user32.dll")]
        public static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);

        [DllImport("user32.dll")]
        public static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        [DllImport("user32.dll")]
        public static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();
    }

    public class OverlayForm : Form
    {
        private readonly WebView2 webView = new WebView2();
        private readonly string initialUrl;
        private readonly string userDataDir;
        private string hotkeySpec;
        private bool hotkeyRegistered = false;
        private bool webReady = false;
        private bool userMoved = false;
        private bool startVisible = false;
        private const int HOTKEY_ID = 0xA1D1;

        public OverlayForm(string url, string title, int width, int height, string hotkey, string mode, bool visible)
        {
            initialUrl = url;
            hotkeySpec = hotkey ?? "";
            startVisible = visible;
            userDataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Ardia", "OverlayWebView2", string.IsNullOrEmpty(mode) ? "floating" : mode);

            Text = string.IsNullOrEmpty(title) ? "Ardia Overlay" : title;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            TopMost = true;
            ShowInTaskbar = false;
            BackColor = Color.FromArgb(11, 11, 16);
            MinimumSize = new Size(260, 260);
            Size = new Size(Math.Max(260, width), Math.Max(260, height));
            CenterOnCursorScreen();

            webView.Dock = DockStyle.Fill;
            webView.DefaultBackgroundColor = Color.FromArgb(11, 11, 16);
            Controls.Add(webView);

            Load += OnFormLoad;
            FormClosing += (s, e) => UnregisterCurrentHotkey();
            Move += (s, e) => { if (Visible) userMoved = true; };
        }

        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ClassStyle |= 0x00020000; // CS_DROPSHADOW
                cp.ExStyle |= 0x00000080;    // WS_EX_TOOLWINDOW
                return cp;
            }
        }

        private void ApplyDwmStyling()
        {
            try
            {
                int dark = 1;
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int));
                int corner = Native.DWMWCP_ROUND;
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_WINDOW_CORNER_PREFERENCE, ref corner, sizeof(int));
                int border = 0x002B2624; // subtle dark Ardia border (COLORREF BGR)
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_BORDER_COLOR, ref border, sizeof(int));
            }
            catch { }
        }

        private void CenterOnCursorScreen()
        {
            var scr = Screen.FromPoint(Cursor.Position);
            var wa = scr.WorkingArea;
            int x = wa.Left + Math.Max(8, (wa.Width - Width) / 2);
            int y = wa.Top + Math.Max(8, (wa.Height - Height) / 2);
            Location = new Point(x, y);
        }

        private void ClampToScreen()
        {
            var scr = Screen.FromRectangle(Bounds);
            var wa = scr.WorkingArea;
            int w = Math.Min(Width, wa.Width - 16);
            int h = Math.Min(Height, wa.Height - 16);
            if (w != Width || h != Height) Size = new Size(Math.Max(260, w), Math.Max(260, h));
            int x = Math.Max(wa.Left + 8, Math.Min(Left, wa.Right - Width - 8));
            int y = Math.Max(wa.Top + 8, Math.Min(Top, wa.Bottom - Height - 8));
            Location = new Point(x, y);
        }

        private async void OnFormLoad(object sender, EventArgs e)
        {
            ApplyDwmStyling();
            RegisterHotkeySpec(hotkeySpec);
            StartStdinListener();

            if (!startVisible)
            {
                Opacity = 0;
            }

            try
            {
                Directory.CreateDirectory(userDataDir);
                var env = await CoreWebView2Environment.CreateAsync(null, userDataDir);
                await webView.EnsureCoreWebView2Async(env);
                webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
                webView.CoreWebView2.Settings.AreDevToolsEnabled = false;
                webView.CoreWebView2.Settings.IsStatusBarEnabled = false;
                webView.CoreWebView2.Settings.IsZoomControlEnabled = false;
                webView.CoreWebView2.WebMessageReceived += OnWebMessage;
                webView.CoreWebView2.NavigationStarting += (s, args) =>
                {
                    if (!string.IsNullOrEmpty(args.Uri) &&
                        !args.Uri.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase) &&
                        !args.Uri.StartsWith("about:", StringComparison.OrdinalIgnoreCase) &&
                        (args.Uri.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                         args.Uri.StartsWith("https://", StringComparison.OrdinalIgnoreCase)))
                    {
                        args.Cancel = true;
                        try { Process.Start(new ProcessStartInfo(args.Uri) { UseShellExecute = true }); } catch { }
                    }
                };
                webView.CoreWebView2.NavigationCompleted += (s, args) => { webReady = true; };
                webView.CoreWebView2.Navigate(initialUrl);
                try { Console.Out.WriteLine("{\"type\":\"wv2\",\"ok\":true}"); Console.Out.Flush(); } catch { }
            }
            catch (Exception ex)
            {
                try { Console.Error.WriteLine("WV2_ERR: " + ex.Message); } catch { }
            }

            if (!startVisible && Opacity == 0)
            {
                Hide();
                Opacity = 1;
            }
        }

        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string raw = "";
            try { raw = e.WebMessageAsJson; } catch { return; }
            if (string.IsNullOrEmpty(raw)) return;

            string type = ExtractJsonString(raw, "type");
            if (type == "drag")
            {
                Native.ReleaseCapture();
                Native.SendMessage(Handle, Native.WM_NCLBUTTONDOWN, Native.HTCAPTION, 0);
                userMoved = true;
            }
            else if (type == "resize")
            {
                string edge = ExtractJsonString(raw, "edge");
                int ht = Native.HTBOTTOMRIGHT;
                switch (edge)
                {
                    case "e": ht = Native.HTRIGHT; break;
                    case "w": ht = Native.HTLEFT; break;
                    case "n": ht = Native.HTTOP; break;
                    case "s": ht = Native.HTBOTTOM; break;
                    case "ne": ht = Native.HTTOPRIGHT; break;
                    case "nw": ht = Native.HTTOPLEFT; break;
                    case "sw": ht = Native.HTBOTTOMLEFT; break;
                    default: ht = Native.HTBOTTOMRIGHT; break;
                }
                Native.ReleaseCapture();
                Native.SendMessage(Handle, Native.WM_NCLBUTTONDOWN, ht, 0);
            }
            else if (type == "hide" || type == "close")
            {
                HideOverlay();
            }
            else if (type == "pin")
            {
                bool val = raw.IndexOf("\"value\":true", StringComparison.OrdinalIgnoreCase) >= 0;
                TopMost = val;
            }
            else if (type == "setSize")
            {
                int w = ExtractJsonInt(raw, "width", Width);
                int h = ExtractJsonInt(raw, "height", Height);
                Size = new Size(Math.Max(260, Math.Min(1200, w)), Math.Max(260, Math.Min(1000, h)));
                ClampToScreen();
            }
        }

        public void ShowOverlay()
        {
            if (!userMoved) CenterOnCursorScreen();
            ClampToScreen();
            ApplyDwmStyling();
            Opacity = 1;
            if (!Visible) Show();
            WindowState = FormWindowState.Normal;
            TopMost = true;
            Activate();
            Native.SetForegroundWindow(Handle);
            try { webView.Focus(); } catch { }
            NotifyWeb("shown");
        }

        public void HideOverlay()
        {
            if (Visible) Hide();
            NotifyWeb("hidden");
        }

        public void ToggleOverlay()
        {
            if (Visible) HideOverlay();
            else ShowOverlay();
        }

        private void NotifyWeb(string ev)
        {
            if (!webReady || webView.CoreWebView2 == null) return;
            try
            {
                webView.CoreWebView2.ExecuteScriptAsync("window.__ardiaOverlayEvent && window.__ardiaOverlayEvent('" + ev + "');");
            }
            catch { }
        }

        private void UnregisterCurrentHotkey()
        {
            if (hotkeyRegistered)
            {
                try { Native.UnregisterHotKey(Handle, HOTKEY_ID); } catch { }
                hotkeyRegistered = false;
            }
        }

        public void RegisterHotkeySpec(string spec)
        {
            UnregisterCurrentHotkey();
            hotkeySpec = (spec ?? "").Trim().ToLowerInvariant();
            if (string.IsNullOrEmpty(hotkeySpec) || hotkeySpec == "none") return;

            uint mods = Native.MOD_NOREPEAT;
            uint vk = 0;
            foreach (var part in hotkeySpec.Split('+'))
            {
                var p = part.Trim();
                if (p == "alt" || p == "option") mods |= Native.MOD_ALT;
                else if (p == "ctrl" || p == "control") mods |= Native.MOD_CONTROL;
                else if (p == "shift") mods |= Native.MOD_SHIFT;
                else if (p == "win" || p == "meta" || p == "super") mods |= Native.MOD_WIN;
                else if (p == "space") vk = (uint)Keys.Space;
                else if (p.Length == 1 && p[0] >= 'a' && p[0] <= 'z') vk = (uint)char.ToUpperInvariant(p[0]);
                else if (p.Length == 1 && p[0] >= '0' && p[0] <= '9') vk = (uint)p[0];
                else if (p.StartsWith("f")) { int fn; if (int.TryParse(p.Substring(1), out fn) && fn >= 1 && fn <= 12) vk = (uint)(0x70 + fn - 1); }
            }
            if (vk != 0 && mods != Native.MOD_NOREPEAT)
            {
                hotkeyRegistered = Native.RegisterHotKey(Handle, HOTKEY_ID, mods, vk);
                try { Console.Out.WriteLine("{\"type\":\"hotkey\",\"spec\":\"" + hotkeySpec + "\",\"ok\":" + (hotkeyRegistered ? "true" : "false") + "}"); Console.Out.Flush(); } catch { }
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Native.WM_HOTKEY && m.WParam.ToInt32() == HOTKEY_ID)
            {
                ToggleOverlay();
                return;
            }
            base.WndProc(ref m);
        }

        private void StartStdinListener()
        {
            var t = new Thread(() =>
            {
                try
                {
                    string line;
                    while ((line = Console.In.ReadLine()) != null)
                    {
                        line = line.Trim();
                        if (string.IsNullOrEmpty(line)) continue;
                        string cmd = ExtractJsonString(line, "cmd");
                        BeginInvoke((Action)(() =>
                        {
                            if (cmd == "show") ShowOverlay();
                            else if (cmd == "hide") HideOverlay();
                            else if (cmd == "toggle") ToggleOverlay();
                            else if (cmd == "quit") Application.Exit();
                            else if (cmd == "hotkey") RegisterHotkeySpec(ExtractJsonString(line, "hotkey"));
                            else if (cmd == "resize")
                            {
                                int w = ExtractJsonInt(line, "width", Width);
                                int h = ExtractJsonInt(line, "height", Height);
                                Size = new Size(Math.Max(260, Math.Min(1200, w)), Math.Max(260, Math.Min(1000, h)));
                                ClampToScreen();
                            }
                            else if (cmd == "url")
                            {
                                string u = ExtractJsonString(line, "url");
                                if (!string.IsNullOrEmpty(u) && webView.CoreWebView2 != null)
                                    webView.CoreWebView2.Navigate(u);
                            }
                        }));
                    }
                    // Parent stdin closed -> Ardia exited; clean shutdown
                    BeginInvoke((Action)(() => Application.Exit()));
                }
                catch { }
            });
            t.IsBackground = true;
            t.Start();
        }

        private static string ExtractJsonString(string json, string key)
        {
            var m = Regex.Match(json, "\"" + Regex.Escape(key) + "\"\\s*:\\s*\"((?:\\\\.|[^\"])*)\"");
            if (!m.Success) return "";
            return Regex.Unescape(m.Groups[1].Value);
        }

        private static int ExtractJsonInt(string json, string key, int fallback)
        {
            var m = Regex.Match(json, "\"" + Regex.Escape(key) + "\"\\s*:\\s*(-?\\d+)");
            if (!m.Success) return fallback;
            int v;
            return int.TryParse(m.Groups[1].Value, out v) ? v : fallback;
        }
    }

    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            try { Native.SetProcessDPIAware(); } catch { }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            string url = "about:blank";
            string title = "Ardia Overlay";
            string hotkey = "";
            string mode = "floating";
            int width = 480;
            int height = 600;
            bool visible = false;

            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i];
                string next = (i + 1 < args.Length) ? args[i + 1] : "";
                if (a == "--url") { url = next; i++; }
                else if (a == "--title") { title = next; i++; }
                else if (a == "--hotkey") { hotkey = next; i++; }
                else if (a == "--mode") { mode = next; i++; }
                else if (a == "--width") { int w; if (int.TryParse(next, out w)) width = w; i++; }
                else if (a == "--height") { int h; if (int.TryParse(next, out h)) height = h; i++; }
                else if (a == "--visible") { visible = true; }
            }

            Application.Run(new OverlayForm(url, title, width, height, hotkey, mode, visible));
        }
    }
}
