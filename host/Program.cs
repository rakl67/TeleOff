using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace TeleOff
{
    static class Program
    {
        public const string AppVersion = "1.0.7";
        public static string BaseDir, DataDir, AppDir, UiDir, EngineDir, VendorDir, BackupDir, SnapDir, IconPath, ExePath;

        [STAThread]
        static void Main()
        {
            BaseDir = AppDomain.CurrentDomain.BaseDirectory;
            try { ExePath = Process.GetCurrentProcess().MainModule.FileName; } catch { ExePath = Application.ExecutablePath; }
            DataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TeleOff");
            AppDir = Path.Combine(DataDir, "app");
            UiDir = Path.Combine(AppDir, "ui");
            EngineDir = Path.Combine(AppDir, "engine");
            VendorDir = Path.Combine(AppDir, "vendor");
            BackupDir = Path.Combine(DataDir, "backups");
            SnapDir = Path.Combine(DataDir, "snapshots");
            IconPath = Path.Combine(AppDir, "icon.ico");

            AppDomain.CurrentDomain.AssemblyResolve += ResolveAssembly;
            try { ExtractAll(); } catch { }

            try { SetDllDirectory(VendorDir); LoadLibrary(Path.Combine(VendorDir, "WebView2Loader.dll")); } catch { }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }

        static Assembly ResolveAssembly(object sender, ResolveEventArgs args)
        {
            try
            {
                string name = new AssemblyName(args.Name).Name;
                string p = Path.Combine(VendorDir, name + ".dll");
                if (File.Exists(p)) return Assembly.LoadFrom(p);
            }
            catch { }
            return null;
        }

        static void ExtractAll()
        {
            Directory.CreateDirectory(AppDir);
            var asm = Assembly.GetExecutingAssembly();
            foreach (string name in asm.GetManifestResourceNames())
            {
                if (!name.StartsWith("app/")) continue;
                string rel = name.Substring(4);
                string dst = Path.Combine(AppDir, rel.Replace('/', Path.DirectorySeparatorChar));
                try
                {
                    Directory.CreateDirectory(Path.GetDirectoryName(dst));
                    using (Stream s = asm.GetManifestResourceStream(name))
                    using (FileStream f = File.Create(dst))
                    {
                        if (s != null) s.CopyTo(f);
                    }
                }
                catch { }
            }
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        static extern bool SetDllDirectory(string lpPathName);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        static extern IntPtr LoadLibrary(string lpFileName);
    }

    public class MainForm : Form
    {
        Microsoft.Web.WebView2.WinForms.WebView2 web = null;
        Microsoft.Web.WebView2.Core.CoreWebView2 core = null;
        JavaScriptSerializer ser = new JavaScriptSerializer();
        Dictionary<string, object> catalogRoot = null;
        ArrayList catalogFull = null;
        string gpuVendor = null;
        List<string> gpuNames = new List<string>();

        [DllImport("user32.dll")]
        static extern bool ReleaseCapture();

        [DllImport("kernel32.dll")]
        static extern ulong GetTickCount64();

        [DllImport("user32.dll")]
        static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);

        [DllImport("dwmapi.dll")]
        static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

        [DllImport("gdi32.dll")]
        static extern IntPtr CreateRoundRectRgn(int left, int top, int right, int bottom, int w, int h);

        [DllImport("user32.dll")]
        static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool redraw);

        bool dwmCorners = false;

        [StructLayout(LayoutKind.Sequential)]
        struct MINMAXINFO
        {
            public int r0, r1, maxX, maxY, maxPosX, maxPosY, minX, minY, maxTrackX, maxTrackY;
        }

        public MainForm()
        {
            ser.MaxJsonLength = int.MaxValue;
            Text = "TeleOff";
            FormBorderStyle = FormBorderStyle.Sizable;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(1260, 820);
            MinimumSize = new Size(1000, 680);
            BackColor = Color.FromArgb(4, 3, 8);
            string sz = Environment.GetEnvironmentVariable("TELEOFF_SIZE");
            if (!string.IsNullOrEmpty(sz))
            {
                string[] p = sz.Split('x');
                int w, h;
                if (p.Length == 2 && int.TryParse(p[0], out w) && int.TryParse(p[1], out h) && w >= 600 && h >= 500)
                    ClientSize = new Size(w, h);
            }
            DoubleBuffered = true;
            try { Icon = new Icon(Program.IconPath); } catch { }
            Load += delegate { InitAsync(); };
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            ApplyCorners();
        }

        protected override void OnResize(EventArgs e)
        {
            base.OnResize(e);
            if (!dwmCorners) ApplyCorners();
        }

        void ApplyCorners()
        {
            if (Handle == IntPtr.Zero || WindowState == FormWindowState.Minimized) return;
            bool max = WindowState == FormWindowState.Maximized;
            try
            {
                int pref = max ? 1 : 2;
                dwmCorners = DwmSetWindowAttribute(Handle, 33, ref pref, 4) == 0;
            }
            catch { dwmCorners = false; }
            if (dwmCorners) return;
            try
            {
                if (max || WindowState == FormWindowState.Minimized) { SetWindowRgn(Handle, IntPtr.Zero, true); return; }
                int r = 10;
                IntPtr rgn = CreateRoundRectRgn(0, 0, Width + 1, Height + 1, r, r);
                SetWindowRgn(Handle, rgn, true);
            }
            catch { }
        }

        protected override void WndProc(ref Message m)
        {
            const int WM_NCCALCSIZE = 0x0083;
            const int WM_GETMINMAXINFO = 0x0024;
            if (m.Msg == WM_NCCALCSIZE && m.WParam != IntPtr.Zero)
            {
                m.Result = IntPtr.Zero;
                return;
            }
            if (m.Msg == WM_GETMINMAXINFO)
            {
                base.WndProc(ref m);
                try
                {
                    MINMAXINFO mmi = (MINMAXINFO)Marshal.PtrToStructure(m.LParam, typeof(MINMAXINFO));
                    mmi.minX = MinimumSize.Width;
                    mmi.minY = MinimumSize.Height;
                    Marshal.StructureToPtr(mmi, m.LParam, true);
                    m.Result = IntPtr.Zero;
                    return;
                }
                catch { }
            }
            base.WndProc(ref m);
        }

        async void InitAsync()
        {
            try
            {
                string userData = Path.Combine(Program.DataDir, "WebView2");
                Directory.CreateDirectory(userData);
                var env = await Microsoft.Web.WebView2.Core.CoreWebView2Environment.CreateAsync(null, userData);
                web = new Microsoft.Web.WebView2.WinForms.WebView2();
                web.Dock = DockStyle.Fill;
                web.DefaultBackgroundColor = Color.FromArgb(255, 4, 3, 8);
                Controls.Add(web);
                await web.EnsureCoreWebView2Async(env);
                var c = web.CoreWebView2;
                core = c;
                c.Settings.AreDefaultContextMenusEnabled = false;
                c.Settings.IsZoomControlEnabled = false;
                c.Settings.IsStatusBarEnabled = false;
                c.Settings.IsBuiltInErrorPageEnabled = false;
                c.SetVirtualHostNameToFolderMapping("teleoff.local", Program.UiDir, Microsoft.Web.WebView2.Core.CoreWebView2HostResourceAccessKind.Allow);
                c.WebMessageReceived += OnWebMessage;
                c.NavigationCompleted += OnNavDone;
                var bg = Environment.GetEnvironmentVariable("TELEOFF_BG");
                var url = "https://teleoff.local/index.html";
                if (!string.IsNullOrWhiteSpace(bg)) url += "?bg=" + Uri.EscapeDataString(bg.Trim());
                c.Navigate(url);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Не удалось открыть интерфейс. Нужен компонент «Microsoft Edge WebView2 Runtime» — в Windows 11 он уже есть, для Windows 10 его ставит Windows Update.\n\n" + ex.Message, "TeleOff", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        async void OnNavDone(object sender, Microsoft.Web.WebView2.Core.CoreWebView2NavigationCompletedEventArgs e)
        {
            if (!e.IsSuccess) return;
            string shot = Environment.GetEnvironmentVariable("TELEOFF_SHOT");
            if (string.IsNullOrEmpty(shot)) return;
            try
            {
                int wait = 3000;
                int.TryParse(Environment.GetEnvironmentVariable("TELEOFF_SHOT_WAIT"), out wait);
                if (wait <= 0) wait = 3000;
                await Task.Delay(wait);
                string eval = Environment.GetEnvironmentVariable("TELEOFF_EVAL");
                string eval2 = Environment.GetEnvironmentVariable("TELEOFF_EVAL2");
                if (!string.IsNullOrEmpty(eval) || !string.IsNullOrEmpty(eval2))
                {
                    string r = !string.IsNullOrEmpty(eval) ? await web.ExecuteScriptAsync(eval) : "";
                    int ew = 3000;
                    int.TryParse(Environment.GetEnvironmentVariable("TELEOFF_EVAL_WAIT"), out ew);
                    if (ew <= 0) ew = 3000;
                    await Task.Delay(ew);
                    string r2 = !string.IsNullOrEmpty(eval2) ? await web.ExecuteScriptAsync(eval2) : "";
                    try { File.WriteAllText(shot + ".txt", (r ?? "") + "\n" + (r2 ?? ""), Encoding.UTF8); } catch { }
                }
                using (var fs = File.Create(shot))
                {
                    await web.CoreWebView2.CapturePreviewAsync(Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat.Png, fs);
                }
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(shot + ".txt", "ERR " + ex.Message, Encoding.UTF8); } catch { }
            }
            Close();
        }

        void Post(object obj)
        {
            if (web == null) return;
            string s = ser.Serialize(obj);
            Action send = delegate { try { if (core != null) core.PostWebMessageAsJson(s); } catch { } };
            try
            {
                if (IsDisposed) return;
                if (InvokeRequired) BeginInvoke(send); else send();
            }
            catch { }
        }

        void Reply(int rid, object result)
        {
            var d = new Dictionary<string, object>();
            d["rid"] = rid;
            d["result"] = result;
            Post(d);
        }

        static Dictionary<string, object> ResultDict(bool ok, string error)
        {
            var d = new Dictionary<string, object>();
            d["ok"] = ok;
            if (error != null) d["error"] = error;
            return d;
        }

        void OnWebMessage(object sender, Microsoft.Web.WebView2.Core.CoreWebView2WebMessageReceivedEventArgs e)
        {
            Dictionary<string, object> msg;
            try { msg = ser.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson); }
            catch { return; }
            if (msg == null) return;
            string method = msg.ContainsKey("method") ? Convert.ToString(msg["method"]) : "";
            int rid = 0;
            if (msg.ContainsKey("id") && msg["id"] != null) { try { rid = Convert.ToInt32(msg["id"]); } catch { } }
            var args = new Dictionary<string, object>();
            if (msg.ContainsKey("args") && msg["args"] is Dictionary<string, object>) args = (Dictionary<string, object>)msg["args"];

            switch (method)
            {
                case "init": Reply(rid, MakeInit()); break;
                case "listBackups": Reply(rid, ReadBackups()); break;
                case "listSnapshots": Task.Run(delegate { Reply(rid, ListSnapshots()); }); break;
                case "createSnapshot":
                    {
                        string nm = args.ContainsKey("name") ? Convert.ToString(args["name"]) : "";
                        var stt = args.ContainsKey("states") ? args["states"] as Dictionary<string, object> : null;
                        bool auto = args.ContainsKey("auto") && args["auto"] is bool && (bool)args["auto"];
                        Task.Run(delegate { Reply(rid, CreateSnapshot(nm, stt, auto)); });
                        break;
                    }
                case "deleteSnapshot":
                    {
                        string id = args.ContainsKey("id") ? Convert.ToString(args["id"]) : "";
                        Task.Run(delegate { Reply(rid, DeleteSnapshot(id)); });
                        break;
                    }
                case "exportSnapshot":
                    {
                        string id = args.ContainsKey("id") ? Convert.ToString(args["id"]) : "";
                        Reply(rid, ExportSnapshot(id));
                        break;
                    }
                case "importSnapshot": Reply(rid, ImportSnapshot()); break;
                case "ping": Task.Run(delegate { Reply(rid, RunPing()); }); break;
                case "run": { object req = args.ContainsKey("req") ? args["req"] : null; Task.Run(delegate { RunJob(req, rid); }); break; }
                case "relaunchAdmin": Reply(rid, RelaunchAdmin()); break;
                case "reboot": Reply(rid, RebootPc()); break;
                case "openRestore": try { Process.Start("rstrui.exe"); } catch { } Reply(rid, true); break;
                case "checkUpdate": Task.Run(delegate { Reply(rid, CheckUpdate()); }); break;
                case "installUpdate":
                    {
                        string url = args.ContainsKey("url") ? Convert.ToString(args["url"]) : "";
                        Task.Run(delegate
                        {
                            var ur = InstallUpdate(url);
                            Reply(rid, ur);
                            if (ur.ContainsKey("ok") && ur["ok"] is bool && (bool)ur["ok"])
                            {
                                try { BeginInvoke(new Action(delegate { Close(); })); } catch { }
                            }
                        });
                        break;
                    }
                case "revealPath":
                    {
                        string rp = args.ContainsKey("path") ? Convert.ToString(args["path"]) : "";
                        bool rok = RevealPath(rp);
                        Reply(rid, ResultDict(rok, rok ? null : "путь не найден"));
                        break;
                    }
                case "win":
                    string a = args.ContainsKey("a") ? Convert.ToString(args["a"]) : "";
                    DoWin(a);
                    Reply(rid, true);
                    break;
            }
        }

        string GetGateway()
        {
            try
            {
                foreach (var ni in NetworkInterface.GetAllNetworkInterfaces())
                {
                    if (ni.OperationalStatus != OperationalStatus.Up) continue;
                    if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback || ni.NetworkInterfaceType == NetworkInterfaceType.Tunnel) continue;
                    var ip = ni.GetIPProperties();
                    if (ip == null || ip.GatewayAddresses == null) continue;
                    foreach (var g in ip.GatewayAddresses)
                    {
                        if (g == null || g.Address == null) continue;
                        if (g.Address.AddressFamily != System.Net.Sockets.AddressFamily.InterNetwork) continue;
                        string s = g.Address.ToString();
                        if (s.Length == 0 || s == "0.0.0.0") continue;
                        return s;
                    }
                }
            }
            catch { }
            return "";
        }

        class PingTarget
        {
            public string id, name, host, kind, ip = "";
            public int sent, received;
            public int min = int.MaxValue, max = 0, sum = 0;
            public List<int> times = new List<int>();
            public bool dead;
            public Ping ping;
        }

        void PingOnce(PingTarget t, int timeout)
        {
            try
            {
                PingReply r = t.ping.Send(t.host, timeout, new byte[32]);
                if (r != null && r.Status == IPStatus.Success)
                {
                    int ms = (int)r.RoundtripTime;
                    t.received++;
                    t.times.Add(ms);
                    if (ms < t.min) t.min = ms;
                    if (ms > t.max) t.max = ms;
                    t.sum += ms;
                    if ((t.ip == null || t.ip.Length == 0) && r.Address != null) t.ip = r.Address.ToString();
                }
            }
            catch { }
        }

        Dictionary<string, object> RunPing()
        {
            var result = new Dictionary<string, object>();
            try
            {
                var list = new List<PingTarget>();
                string gw = GetGateway();
                if (gw.Length > 0) { var g = new PingTarget(); g.id = "gateway"; g.name = "Роутер"; g.host = gw; g.kind = "gateway"; list.Add(g); }
                var dns = new List<PingTarget>();
                string[][] known = new string[][] {
                    new[] { "cloudflare", "Cloudflare", "1.1.1.1" },
                    new[] { "google", "Google", "8.8.8.8" },
                    new[] { "quad9", "Quad9", "9.9.9.9" },
                    new[] { "yandex", "Яндекс DNS", "77.88.8.8" }
                };
                foreach (var k in known)
                {
                    var t = new PingTarget();
                    t.id = k[0]; t.name = k[1]; t.host = k[2]; t.kind = "dns";
                    dns.Add(t); list.Add(t);
                }
                const int rounds = 5;
                try
                {
                    foreach (var t in list) t.ping = new Ping();
                    for (int round = 0; round < rounds; round++)
                    {
                        foreach (var t in list)
                        {
                            if (t.dead) continue;
                            PingOnce(t, 600);
                            t.sent++;
                        }
                        if (round == 1)
                        {
                            foreach (var t in list) if (t.received == 0) t.dead = true;
                        }
                        if (round < rounds - 1) System.Threading.Thread.Sleep(320);
                    }
                    System.Threading.Thread.Sleep(350);
                    foreach (var t in list)
                    {
                        if (t.dead) continue;
                        int missed = rounds - t.received;
                        if (missed <= 0) continue;
                        for (int i = 0; i < missed && t.received < rounds; i++)
                        {
                            PingOnce(t, 600);
                            if (i < missed - 1) System.Threading.Thread.Sleep(260);
                        }
                    }
                }
                finally
                {
                    foreach (var t in list) { try { if (t.ping != null) t.ping.Dispose(); } catch { } }
                }
                var targets = new List<Dictionary<string, object>>();
                foreach (var t in list)
                {
                    var o = new Dictionary<string, object>();
                    o["id"] = t.id;
                    o["name"] = t.name;
                    o["host"] = t.host;
                    o["kind"] = t.kind;
                    o["ip"] = t.ip ?? "";
                    o["times"] = t.times;
                    o["sent"] = rounds;
                    o["lost"] = t.dead ? rounds : Math.Max(0, rounds - t.received);
                    if (t.received > 0)
                    {
                        o["min"] = t.min;
                        o["max"] = t.max;
                        o["avg"] = Math.Round((double)t.sum / t.received, 1);
                        o["jitter"] = t.max - t.min;
                    }
                    targets.Add(o);
                }
                result["ok"] = true;
                result["targets"] = targets;
                result["gateway"] = gw;
                var dnsNow = new List<string>();
                try
                {
                    foreach (var ni in NetworkInterface.GetAllNetworkInterfaces())
                    {
                        if (ni.OperationalStatus != OperationalStatus.Up) continue;
                        if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback || ni.NetworkInterfaceType == NetworkInterfaceType.Tunnel) continue;
                        var ip = ni.GetIPProperties();
                        if (ip == null || ip.DnsAddresses == null) continue;
                        foreach (var a in ip.DnsAddresses)
                        {
                            if (a == null || a.AddressFamily != System.Net.Sockets.AddressFamily.InterNetwork) continue;
                            string s = a.ToString();
                            if (s.Length > 0 && !dnsNow.Contains(s)) dnsNow.Add(s);
                        }
                    }
                }
                catch { }
                result["current"] = dnsNow;
            }
            catch (Exception ex)
            {
                result["ok"] = false;
                result["error"] = ex.Message;
            }
            return result;
        }

        void DoWin(string a)
        {
            if (a == "min") { WindowState = FormWindowState.Minimized; }
            else if (a == "max")
            {
                if (WindowState == FormWindowState.Maximized) WindowState = FormWindowState.Normal;
                else
                {
                    MaximizedBounds = Screen.FromControl(this).WorkingArea;
                    WindowState = FormWindowState.Maximized;
                }
            }
            else if (a == "close") { Close(); }
            else if (a == "drag")
            {
                ReleaseCapture();
                SendMessage(Handle, 0xA1, (IntPtr)0x2, IntPtr.Zero);
            }
            else if (a != null && a.StartsWith("resize-"))
            {
                if (WindowState != FormWindowState.Normal) return;
                int ht = 0;
                switch (a.Substring(7))
                {
                    case "l": ht = 10; break;
                    case "r": ht = 11; break;
                    case "t": ht = 12; break;
                    case "tl": ht = 13; break;
                    case "tr": ht = 14; break;
                    case "b": ht = 15; break;
                    case "bl": ht = 16; break;
                    case "br": ht = 17; break;
                }
                if (ht != 0)
                {
                    ReleaseCapture();
                    SendMessage(Handle, 0xA1, (IntPtr)ht, IntPtr.Zero);
                }
            }
        }

        bool IsAdmin()
        {
            try
            {
                var p = new WindowsPrincipal(WindowsIdentity.GetCurrent());
                return p.IsInRole(WindowsBuiltInRole.Administrator);
            }
            catch { return false; }
        }

        void EnsureCatalog()
        {
            if (catalogRoot != null) return;
            string path = Path.Combine(Program.EngineDir, "catalog.json");
            string txt = File.ReadAllText(path, Encoding.UTF8).TrimStart('\uFEFF');
            catalogRoot = ser.Deserialize<Dictionary<string, object>>(txt);
            catalogFull = catalogRoot["items"] as ArrayList;
            if (catalogFull == null) catalogFull = new ArrayList();
        }

        void EnsureGpu()
        {
            if (gpuVendor != null) return;
            bool hasNvidia = false, hasAmd = false, hasIntel = false;
            try
            {
                using (var baseKey = Microsoft.Win32.Registry.LocalMachine.OpenSubKey(@"SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}"))
                {
                    if (baseKey != null)
                    {
                        foreach (string n in baseKey.GetSubKeyNames())
                        {
                            if (n.Length != 4) continue;
                            bool digits = true;
                            foreach (char ch in n) if (ch < '0' || ch > '9') { digits = false; break; }
                            if (!digits) continue;
                            try
                            {
                                using (var sk = baseKey.OpenSubKey(n))
                                {
                                    if (sk == null) continue;
                                    string desc = Convert.ToString(sk.GetValue("DriverDesc", ""));
                                    if (desc.Length == 0) continue;
                                    string dl = desc.ToLowerInvariant();
                                    if (dl.IndexOf("basic display") >= 0 || dl.IndexOf("basic render") >= 0) continue;
                                    if (!gpuNames.Contains(desc)) gpuNames.Add(desc);
                                    if (dl.IndexOf("nvidia") >= 0) hasNvidia = true;
                                    else if (dl.IndexOf("amd") >= 0 || dl.IndexOf("radeon") >= 0 || dl.IndexOf("advanced micro devices") >= 0) hasAmd = true;
                                    else if (dl.IndexOf("intel") >= 0) hasIntel = true;
                                }
                            }
                            catch { }
                        }
                    }
                }
            }
            catch { }
            if (hasNvidia) gpuVendor = "nvidia";
            else if (hasAmd) gpuVendor = "amd";
            else if (hasIntel) gpuVendor = "intel";
            else gpuVendor = "unknown";
        }

        Dictionary<string, object> MakeInit()
        {
            EnsureGpu();
            var gpu = new Dictionary<string, object>();
            gpu["vendor"] = gpuVendor;
            gpu["names"] = gpuNames;
            var d = new Dictionary<string, object>();
            d["admin"] = IsAdmin();
            d["catalog"] = PublicCatalog();
            d["backups"] = ReadBackups();
            d["backupDir"] = Program.BackupDir;
            d["gpu"] = gpu;
            try { d["bootTime"] = DateTime.UtcNow.AddMilliseconds(-(double)GetTickCount64()).ToString("yyyy-MM-ddTHH:mm:ssZ"); }
            catch { d["bootTime"] = ""; }
            return d;
        }

        Dictionary<string, object> PublicCatalog()
        {
            EnsureCatalog();
            EnsureGpu();
            var items = new ArrayList();
            foreach (object o in catalogFull)
            {
                var it = o as Dictionary<string, object>;
                if (it == null) continue;
                string needGpu = it.ContainsKey("gpu") && it["gpu"] != null ? Convert.ToString(it["gpu"]) : "";
                if (needGpu.Length > 0 && gpuVendor != "unknown" && needGpu != gpuVendor) continue;
                var p = new Dictionary<string, object>();
                p["id"] = it["id"];
                p["section"] = it["section"];
                p["title"] = it["title"];
                p["what"] = it["what"];
                p["stops"] = it.ContainsKey("stops") ? it["stops"] : "";
                p["risk"] = it.ContainsKey("risk") ? it["risk"] : "safe";
                p["gpu"] = needGpu.Length > 0 ? needGpu : null;
                p["reboot"] = it.ContainsKey("reboot") && it["reboot"] is bool && (bool)it["reboot"];
                var ch = it["checks"] as ArrayList;
                p["checks"] = ch != null ? ch.Count : 0;
                items.Add(p);
            }
            var d = new Dictionary<string, object>();
            d["sections"] = catalogRoot["sections"];
            d["items"] = items;
            return d;
        }

        ArrayList ReadBackups()
        {
            var list = new List<Dictionary<string, object>>();
            try
            {
                if (Directory.Exists(Program.BackupDir))
                {
                    foreach (string f in Directory.GetFiles(Program.BackupDir, "*.json"))
                    {
                        try
                        {
                            string txt = File.ReadAllText(f, Encoding.UTF8).TrimStart('\uFEFF');
                            var b = ser.Deserialize<Dictionary<string, object>>(txt);
                            if (b == null) continue;
                            var e = new Dictionary<string, object>();
                            e["id"] = b.ContainsKey("id") ? b["id"] : Path.GetFileNameWithoutExtension(f);
                            e["title"] = b.ContainsKey("title") ? b["title"] : "";
                            e["appliedAt"] = b.ContainsKey("appliedAt") ? b["appliedAt"] : "";
                            var arr = b.ContainsKey("entries") ? b["entries"] as ArrayList : null;
                            e["entries"] = arr != null ? arr.Count : 0;
                            list.Add(e);
                        }
                        catch { }
                    }
                }
            }
            catch { }
            try
            {
                var have = new HashSet<string>();
                foreach (var b in list) have.Add(Convert.ToString(b["id"]));
                using (var rk = Microsoft.Win32.Registry.LocalMachine.OpenSubKey("SOFTWARE\\TeleOff\\Backups", false))
                {
                    if (rk != null)
                    {
                        foreach (string name in rk.GetValueNames())
                        {
                            if (have.Contains(name)) continue;
                            string txt = Convert.ToString(rk.GetValue(name));
                            if (string.IsNullOrEmpty(txt)) continue;
                            try
                            {
                                var b = ser.Deserialize<Dictionary<string, object>>(txt);
                                if (b == null) continue;
                                var e = new Dictionary<string, object>();
                                e["id"] = b.ContainsKey("id") ? b["id"] : name;
                                e["title"] = b.ContainsKey("title") ? b["title"] : "";
                                e["appliedAt"] = b.ContainsKey("appliedAt") ? b["appliedAt"] : "";
                                var arr = b.ContainsKey("entries") ? b["entries"] as ArrayList : null;
                                e["entries"] = arr != null ? arr.Count : 0;
                                list.Add(e);
                            }
                            catch { }
                        }
                    }
                }
            }
            catch { }
            list.Sort(delegate(Dictionary<string, object> a, Dictionary<string, object> b)
            {
                return string.CompareOrdinal(Convert.ToString(b["appliedAt"]), Convert.ToString(a["appliedAt"]));
            });
            return new ArrayList(list);
        }

        ArrayList PickRevertItems(List<string> ids)
        {
            var items = PickItems(ids);
            var have = new HashSet<string>();
            foreach (object o in items)
            {
                var d = o as Dictionary<string, object>;
                if (d != null) have.Add(Convert.ToString(d["id"]));
            }
            foreach (string id in ids)
            {
                if (have.Contains(id)) continue;
                string f = Path.Combine(Program.BackupDir, id + ".json");
                string raw = null;
                try { if (File.Exists(f)) raw = File.ReadAllText(f, Encoding.UTF8).TrimStart('\uFEFF'); } catch { }
                if (string.IsNullOrEmpty(raw))
                {
                    try
                    {
                        using (var rk = Microsoft.Win32.Registry.LocalMachine.OpenSubKey("SOFTWARE\\TeleOff\\Backups", false))
                        {
                            if (rk != null) raw = Convert.ToString(rk.GetValue(id));
                        }
                    }
                    catch { }
                }
                if (string.IsNullOrEmpty(raw)) continue;
                string title = id;
                try
                {
                    var b = ser.Deserialize<Dictionary<string, object>>(raw);
                    if (b != null && b.ContainsKey("title") && b["title"] != null) title = Convert.ToString(b["title"]);
                }
                catch { }
                var p = new Dictionary<string, object>();
                p["id"] = id;
                p["title"] = title;
                items.Add(p);
            }
            return items;
        }

        ArrayList PickItems(List<string> ids)
        {
            EnsureCatalog();
            var set = new HashSet<string>(ids);
            var outList = new ArrayList();
            foreach (object o in catalogFull)
            {
                var it = o as Dictionary<string, object>;
                if (it == null) continue;
                string id = Convert.ToString(it["id"]);
                if (set.Count > 0 && !set.Contains(id)) continue;
                var p = new Dictionary<string, object>();
                p["id"] = id;
                p["title"] = it["title"];
                p["checks"] = it["checks"];
                outList.Add(p);
            }
            return outList;
        }

        void RunJob(object reqObj, int rid)
        {
            bool ok = false;
            string error = null;
            string tmp = null;
            var evList = new ArrayList();
            try
            {
                var req = reqObj as Dictionary<string, object>;
                if (req == null) { Reply(rid, ResultDict(false, "пустой запрос")); return; }
                string action = req.ContainsKey("action") ? Convert.ToString(req["action"]) : "";
                var ids = new List<string>();
                if (req.ContainsKey("ids") && req["ids"] is ArrayList)
                {
                    foreach (object o in (ArrayList)req["ids"]) ids.Add(Convert.ToString(o));
                }
                var job = new Dictionary<string, object>();
                if (action == "scan") { job["mode"] = "scan"; job["items"] = PickItems(ids); job["backupDir"] = Program.BackupDir; }
                else if (action == "apply") { job["mode"] = "apply"; job["items"] = PickItems(ids); job["backupDir"] = Program.BackupDir; }
                else if (action == "revert")
                {
                    if (ids.Count == 0)
                    {
                        foreach (object o in ReadBackups())
                        {
                            var b = o as Dictionary<string, object>;
                            if (b != null) ids.Add(Convert.ToString(b["id"]));
                        }
                    }
                    job["mode"] = "revert"; job["items"] = PickRevertItems(ids); job["backupDir"] = Program.BackupDir;
                }
                else if (action == "dns-best")
                {
                    string provider = req.ContainsKey("provider") ? Convert.ToString(req["provider"]) : "";
                    string pname = req.ContainsKey("name") ? Convert.ToString(req["name"]) : provider;
                    var srv = new List<string>();
                    if (req.ContainsKey("servers") && req["servers"] is ArrayList)
                    {
                        foreach (object o in (ArrayList)req["servers"]) { string s = Convert.ToString(o); if (s.Length > 0 && !srv.Contains(s)) srv.Add(s); }
                    }
                    if (provider.Length == 0 || srv.Count == 0) { Reply(rid, ResultDict(false, "не выбран DNS-сервер")); return; }
                    var item = new Dictionary<string, object>();
                    item["id"] = "dns_best";
                    item["title"] = "Лучший DNS по проверке задержки (" + pname + ")";
                    var chk = new Dictionary<string, object>();
                    chk["type"] = "dns";
                    chk["servers"] = srv;
                    chk["label"] = "DNS " + pname + ": " + string.Join(", ", srv.ToArray());
                    var chks = new ArrayList();
                    chks.Add(chk);
                    item["checks"] = chks;
                    var arr = new ArrayList();
                    arr.Add(item);
                    job["mode"] = "apply"; job["items"] = arr; job["backupDir"] = Program.BackupDir;
                }
                else if (action == "checkpoint")
                {
                    job["mode"] = "checkpoint";
                    job["enableProtection"] = req.ContainsKey("enableProtection") && req["enableProtection"] is bool && (bool)req["enableProtection"];
                    job["force"] = req.ContainsKey("force") && req["force"] is bool && (bool)req["force"];
                }
                else if (action == "points") { job["mode"] = "points"; }
                else if (action == "delete-point")
                {
                    job["mode"] = "delete-point";
                    if (req.ContainsKey("seq")) job["seq"] = Convert.ToInt32(req["seq"]);
                }
                else if (action == "junk-scan") { job["mode"] = "junk-scan"; job["backupDir"] = Program.BackupDir; }
                else if (action == "junk-clean") { job["mode"] = "junk-clean"; job["backupDir"] = Program.BackupDir; }
                else if (action == "mem-info") { job["mode"] = "mem-info"; job["backupDir"] = Program.BackupDir; }
                else if (action == "pagefile-set") { job["mode"] = "pagefile-set"; job["backupDir"] = Program.BackupDir; }
                else if (action == "dns-info") { job["mode"] = "dns-info"; job["backupDir"] = Program.BackupDir; }
                else if (action == "dns-custom")
                {
                    var srv = new List<string>();
                    if (req.ContainsKey("servers") && req["servers"] is ArrayList)
                    {
                        foreach (object o in (ArrayList)req["servers"])
                        {
                            string s = Convert.ToString(o).Trim();
                            if (s.Length > 0 && !srv.Contains(s)) srv.Add(s);
                        }
                    }
                    if (srv.Count == 0) { Reply(rid, ResultDict(false, "не указаны DNS-серверы")); return; }
                    foreach (string s in srv)
                    {
                        System.Net.IPAddress ip;
                        if (!System.Net.IPAddress.TryParse(s, out ip) || ip.AddressFamily != System.Net.Sockets.AddressFamily.InterNetwork)
                        {
                            Reply(rid, ResultDict(false, "неверный адрес DNS: " + s));
                            return;
                        }
                    }
                    if (srv.Count > 2) srv = srv.GetRange(0, 2);
                    var item = new Dictionary<string, object>();
                    item["id"] = "dns_custom";
                    item["title"] = "Свои DNS-серверы (" + string.Join(", ", srv.ToArray()) + ")";
                    var chk = new Dictionary<string, object>();
                    chk["type"] = "dns";
                    chk["servers"] = srv;
                    chk["label"] = "DNS: " + string.Join(", ", srv.ToArray());
                    string doh = req.ContainsKey("doh") ? Convert.ToString(req["doh"]).Trim() : "";
                    if (doh.Length > 0 && doh.StartsWith("https://")) chk["doh"] = doh;
                    var chks = new ArrayList();
                    chks.Add(chk);
                    item["checks"] = chks;
                    var arr = new ArrayList();
                    arr.Add(item);
                    job["mode"] = "apply"; job["items"] = arr; job["backupDir"] = Program.BackupDir;
                }
                else if (action == "startup-list") { job["mode"] = "startup-list"; }
                else if (action == "startup-set")
                {
                    job["mode"] = "startup-set";
                    job["name"] = req.ContainsKey("name") ? Convert.ToString(req["name"]) : "";
                    job["location"] = req.ContainsKey("location") ? Convert.ToString(req["location"]) : "";
                    job["disable"] = req.ContainsKey("disable") && req["disable"] is bool && (bool)req["disable"];
                }
                else if (action == "hardware") { job["mode"] = "hardware"; }
                else if (action == "power-info") { job["mode"] = "power-info"; }
                else if (action == "power-set")
                {
                    job["mode"] = "power-set";
                    job["target"] = req.ContainsKey("target") ? Convert.ToString(req["target"]) : "";
                }
                else if (action == "diag")
                {
                    job["mode"] = "diag";
                    job["tool"] = req.ContainsKey("tool") ? Convert.ToString(req["tool"]) : "";
                }
                else { Reply(rid, ResultDict(false, "неизвестное действие")); return; }

                tmp = Path.Combine(Path.GetTempPath(), "teleoff-job-" + Process.GetCurrentProcess().Id + "-" + DateTime.Now.Ticks + ".json");
                File.WriteAllText(tmp, ser.Serialize(job), new UTF8Encoding(false));
                string ps1 = Path.Combine(Program.EngineDir, "ps.ps1");
                var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \"" + ps1 + "\" -JobFile \"" + tmp + "\"");
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                psi.StandardOutputEncoding = Encoding.UTF8;

                var fatalLock = new object();
                string fatal = null;
                bool fatalSet = false;
                var errSb = new StringBuilder();

                using (var p = new Process())
                {
                    p.StartInfo = psi;
                    p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (e.Data == null) return;
                        string line = e.Data.Trim();
                        if (line.Length == 0 || line[0] != '{') return;
                        object ev = null;
                        try { ev = ser.DeserializeObject(line); } catch { return; }
                        var evd = ev as Dictionary<string, object>;
                        if (evd != null && evd.ContainsKey("t") && Convert.ToString(evd["t"]) == "fatal")
                        {
                            lock (fatalLock)
                            {
                                fatal = evd.ContainsKey("message") ? Convert.ToString(evd["message"]) : "ошибка";
                                fatalSet = true;
                            }
                        }
                        lock (fatalLock) { evList.Add(ev); }
                        var wrap = new Dictionary<string, object>();
                        wrap["ev"] = ev;
                        Post(wrap);
                    };
                    p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e) { if (e.Data != null) errSb.AppendLine(e.Data); };
                    p.Start();
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    p.WaitForExit();
                    int code = p.ExitCode;
                    lock (fatalLock)
                    {
                        ok = code == 0 && !fatalSet;
                        if (!ok) error = fatalSet ? fatal : (errSb.Length > 0 ? errSb.ToString().Trim() : "PowerShell завершился с кодом " + code);
                    }
                }
            }
            catch (Exception ex) { ok = false; error = ex.Message; }
            try { if (tmp != null && File.Exists(tmp)) File.Delete(tmp); } catch { }
            var rd = new Dictionary<string, object>();
            rd["ok"] = ok;
            rd["error"] = error;
            rd["events"] = evList;
            Reply(rid, rd);
        }

        static string SnapId() { return "bk-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N").Substring(0, 4); }

        static string SafeSnapId(string id)
        {
            if (string.IsNullOrWhiteSpace(id)) return "";
            foreach (char ch in id) if (!(char.IsLetterOrDigit(ch) || ch == '-' || ch == '_')) return "";
            return id;
        }

        List<Dictionary<string, object>> ListSnapshots()
        {
            var list = new List<Dictionary<string, object>>();
            try
            {
                Directory.CreateDirectory(Program.SnapDir);
                foreach (string f in Directory.GetFiles(Program.SnapDir, "*.json"))
                {
                    try
                    {
                        string txt = File.ReadAllText(f, Encoding.UTF8).TrimStart('\uFEFF');
                        var s = ser.Deserialize<Dictionary<string, object>>(txt);
                        if (s == null) continue;
                        if (!s.ContainsKey("id") || s["id"] == null) s["id"] = Path.GetFileNameWithoutExtension(f);
                        if (!s.ContainsKey("states") || !(s["states"] is Dictionary<string, object>)) s["states"] = new Dictionary<string, object>();
                        if (!s.ContainsKey("name") || s["name"] == null) s["name"] = "Бэкап";
                        if (!s.ContainsKey("createdAt") || s["createdAt"] == null) s["createdAt"] = "";
                        list.Add(s);
                    }
                    catch { }
                }
            }
            catch { }
            list.Sort(delegate(Dictionary<string, object> da, Dictionary<string, object> db)
            {
                string ca = da != null ? Convert.ToString(da["createdAt"]) : "";
                string cb = db != null ? Convert.ToString(db["createdAt"]) : "";
                return string.CompareOrdinal(cb, ca);
            });
            return list;
        }

        Dictionary<string, object> CreateSnapshot(string name, Dictionary<string, object> states, bool auto)
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            try
            {
                Directory.CreateDirectory(Program.SnapDir);
                var snap = new Dictionary<string, object>();
                string id = SnapId();
                snap["id"] = id;
                snap["name"] = string.IsNullOrWhiteSpace(name) ? "Бэкап" : name.Trim();
                snap["createdAt"] = DateTime.Now.ToString("yyyy-MM-ddTHH:mm:ss");
                snap["app"] = Program.AppVersion;
                snap["auto"] = auto;
                snap["states"] = states ?? new Dictionary<string, object>();
                File.WriteAllText(Path.Combine(Program.SnapDir, id + ".json"), ser.Serialize(snap), new UTF8Encoding(false));
                try
                {
                    var all = Directory.GetFiles(Program.SnapDir, "*.json");
                    if (all.Length > 60)
                    {
                        Array.Sort(all, delegate(string x, string y) { return File.GetLastWriteTimeUtc(x).CompareTo(File.GetLastWriteTimeUtc(y)); });
                        for (int i = 0; i < all.Length - 60; i++) { try { File.Delete(all[i]); } catch { } }
                    }
                }
                catch { }
                d["ok"] = true;
                d["snapshot"] = snap;
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        Dictionary<string, object> DeleteSnapshot(string id)
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            try
            {
                string sid = SafeSnapId(id);
                if (sid.Length == 0) { d["error"] = "Неверный бэкап"; return d; }
                string f = Path.Combine(Program.SnapDir, sid + ".json");
                if (!File.Exists(f)) { d["error"] = "Бэкап не найден"; return d; }
                File.Delete(f);
                d["ok"] = true;
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        Dictionary<string, object> ExportSnapshot(string id)
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            try
            {
                string sid = SafeSnapId(id);
                if (sid.Length == 0) { d["error"] = "Неверный бэкап"; return d; }
                string f = Path.Combine(Program.SnapDir, sid + ".json");
                if (!File.Exists(f)) { d["error"] = "Бэкап не найден"; return d; }
                var snap = ser.Deserialize<Dictionary<string, object>>(File.ReadAllText(f, Encoding.UTF8).TrimStart('\uFEFF'));
                if (snap == null) { d["error"] = "Не удалось прочитать бэкап"; return d; }
                using (var dlg = new SaveFileDialog())
                {
                    dlg.Title = "Сохранить бэкап TeleOff";
                    dlg.Filter = "Бэкап TeleOff (*.json)|*.json";
                    dlg.FileName = "TeleOff-backup-" + sid + ".json";
                    if (dlg.ShowDialog() != DialogResult.OK) { d["canceled"] = true; return d; }
                    File.WriteAllText(dlg.FileName, ser.Serialize(snap), new UTF8Encoding(false));
                    d["ok"] = true;
                    d["path"] = dlg.FileName;
                }
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        Dictionary<string, object> ImportSnapshot()
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            try
            {
                using (var dlg = new OpenFileDialog())
                {
                    dlg.Title = "Загрузить бэкап TeleOff";
                    dlg.Filter = "Бэкап TeleOff (*.json)|*.json|Все файлы (*.*)|*.*";
                    if (dlg.ShowDialog() != DialogResult.OK) { d["canceled"] = true; return d; }
                    string txt = File.ReadAllText(dlg.FileName, Encoding.UTF8).TrimStart('\uFEFF');
                    var snap = ser.Deserialize<Dictionary<string, object>>(txt);
                    if (snap == null || !snap.ContainsKey("states") || !(snap["states"] is Dictionary<string, object>))
                    {
                        d["error"] = "Это не файл бэкапа TeleOff";
                        return d;
                    }
                    Directory.CreateDirectory(Program.SnapDir);
                    string id = SnapId();
                    snap["id"] = id;
                    string nm = snap.ContainsKey("name") && snap["name"] != null ? Convert.ToString(snap["name"]) : "";
                    if (string.IsNullOrWhiteSpace(nm)) nm = Path.GetFileNameWithoutExtension(dlg.FileName);
                    snap["name"] = nm;
                    snap["createdAt"] = DateTime.Now.ToString("yyyy-MM-ddTHH:mm:ss");
                    snap["app"] = Program.AppVersion;
                    snap["auto"] = false;
                    File.WriteAllText(Path.Combine(Program.SnapDir, id + ".json"), ser.Serialize(snap), new UTF8Encoding(false));
                    d["ok"] = true;
                    d["snapshot"] = snap;
                }
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        Dictionary<string, object> CheckUpdate()
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            d["current"] = Program.AppVersion;
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                var req = (HttpWebRequest)WebRequest.Create("https://api.github.com/repos/rakl67/TeleOff/releases/latest");
                req.UserAgent = "TeleOff/" + Program.AppVersion;
                req.Accept = "application/vnd.github+json";
                req.Timeout = 8000;
                req.ReadWriteTimeout = 8000;
                string txt;
                using (var resp = (HttpWebResponse)req.GetResponse())
                using (var sr = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
                    txt = sr.ReadToEnd();
                var rel = ser.Deserialize<Dictionary<string, object>>(txt);
                if (rel == null) return d;
                string tag = rel.ContainsKey("tag_name") ? Convert.ToString(rel["tag_name"]) : "";
                string latest = tag.TrimStart('v', 'V');
                if (latest.Length == 0) return d;
                string dl = "", html = rel.ContainsKey("html_url") ? Convert.ToString(rel["html_url"]) : "";
                long size = 0;
                var assets = rel.ContainsKey("assets") ? rel["assets"] as ArrayList : null;
                if (assets != null)
                {
                    foreach (object ao in assets)
                    {
                        var a = ao as Dictionary<string, object>;
                        if (a == null) continue;
                        string nm = a.ContainsKey("name") ? Convert.ToString(a["name"]) : "";
                        if (!string.Equals(nm, "TeleOff.exe", StringComparison.OrdinalIgnoreCase)) continue;
                        dl = a.ContainsKey("browser_download_url") ? Convert.ToString(a["browser_download_url"]) : "";
                        if (a.ContainsKey("size")) { try { size = Convert.ToInt64(a["size"]); } catch { } }
                        break;
                    }
                }
                d["ok"] = true;
                d["latest"] = latest;
                d["tag"] = tag;
                d["url"] = html;
                d["downloadUrl"] = dl;
                d["size"] = size;
                d["hasUpdate"] = CompareVersion(latest, Program.AppVersion) > 0;
                d["notes"] = rel.ContainsKey("body") ? Convert.ToString(rel["body"]) : "";
                d["publishedAt"] = rel.ContainsKey("published_at") ? Convert.ToString(rel["published_at"]) : "";
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        static int CompareVersion(string a, string b)
        {
            string[] pa = (a ?? "").Split('-')[0].Split('.');
            string[] pb = (b ?? "").Split('-')[0].Split('.');
            int n = Math.Max(pa.Length, pb.Length);
            for (int i = 0; i < n; i++)
            {
                int x = 0, y = 0;
                if (i < pa.Length) int.TryParse(pa[i], out x);
                if (i < pb.Length) int.TryParse(pb[i], out y);
                if (x != y) return x < y ? -1 : 1;
            }
            return 0;
        }

        static string PsQuote(string s)
        {
            return "'" + (s ?? "").Replace("'", "''") + "'";
        }

        Dictionary<string, object> InstallUpdate(string url)
        {
            var d = new Dictionary<string, object>();
            d["ok"] = false;
            try
            {
                if (string.IsNullOrWhiteSpace(url) || !url.StartsWith("https://")) { d["error"] = "Неверная ссылка на обновление"; return d; }
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                string tmpDir = Path.Combine(Path.GetTempPath(), "TeleOffUpdate");
                Directory.CreateDirectory(tmpDir);
                string newExe = Path.Combine(tmpDir, "TeleOff-new.exe");
                try { if (File.Exists(newExe)) File.Delete(newExe); } catch { }
                var req = (HttpWebRequest)WebRequest.Create(url);
                req.UserAgent = "TeleOff/" + Program.AppVersion;
                req.Timeout = 30000;
                req.ReadWriteTimeout = 30000;
                using (var resp = (HttpWebResponse)req.GetResponse())
                using (var rs = resp.GetResponseStream())
                using (var fs = File.Create(newExe))
                    rs.CopyTo(fs);
                long len = new FileInfo(newExe).Length;
                if (len < 200000) { d["error"] = "Файл обновления скачался не полностью"; return d; }
                string oldExe = Program.ExePath;
                string ps1 = Path.Combine(tmpDir, "update.ps1");
                int pid = Process.GetCurrentProcess().Id;
                string script =
                    "$ErrorActionPreference = 'SilentlyContinue'\r\n" +
                    "Wait-Process -Id " + pid + " -Timeout 40\r\n" +
                    "Start-Sleep -Milliseconds 600\r\n" +
                    "$old = " + PsQuote(oldExe) + "\r\n" +
                    "$new = " + PsQuote(newExe) + "\r\n" +
                    "for ($i = 0; $i -lt 40; $i++) {\r\n" +
                    "  try { Copy-Item -LiteralPath $new -Destination $old -Force -ErrorAction Stop; break } catch { Start-Sleep -Milliseconds 500 }\r\n" +
                    "}\r\n" +
                    "if (Test-Path -LiteralPath $old) { Start-Process -FilePath $old }\r\n" +
                    "Remove-Item -LiteralPath $new -Force -ErrorAction SilentlyContinue\r\n" +
                    "Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue\r\n";
                File.WriteAllText(ps1, script, new UTF8Encoding(true));
                var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File \"" + ps1 + "\"");
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                Process.Start(psi);
                d["ok"] = true;
                d["size"] = len;
            }
            catch (Exception ex) { d["error"] = ex.Message; }
            return d;
        }

        bool RevealPath(string path)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(path)) return false;
                path = path.Trim().Trim('"');
                string arg = null;
                if (Directory.Exists(path)) arg = "\"" + path + "\"";
                else if (File.Exists(path)) arg = "/select,\"" + path + "\"";
                else
                {
                    string dir = Path.GetDirectoryName(path);
                    if (!string.IsNullOrEmpty(dir) && Directory.Exists(dir)) arg = "\"" + dir + "\"";
                }
                if (arg == null) return false;
                var psi = new ProcessStartInfo("explorer.exe", arg);
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                Process.Start(psi);
                return true;
            }
            catch { return false; }
        }

        Dictionary<string, object> RebootPc()
        {
            try
            {
                var psi = new ProcessStartInfo("shutdown.exe", "/r /t 3 /d p:4:1");
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                Process.Start(psi);
                return ResultDict(true, null);
            }
            catch (Exception ex) { return ResultDict(false, ex.Message); }
        }

        Dictionary<string, object> RelaunchAdmin()
        {
            try
            {
                var psi = new ProcessStartInfo(Program.ExePath);
                psi.UseShellExecute = true;
                psi.Verb = "runas";
                psi.WorkingDirectory = Program.BaseDir;
                Process.Start(psi);
                Task.Delay(250).ContinueWith(delegate { try { BeginInvoke(new Action(Close)); } catch { } });
                return ResultDict(true, null);
            }
            catch (Exception ex) { return ResultDict(false, ex.Message); }
        }
    }

}
