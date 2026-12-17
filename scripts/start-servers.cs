using System;
using System.Diagnostics;
using System.IO;

class StartServers {
    static int Main() {
        try {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string backendPython = Path.Combine(baseDir, "backend", ".venv", "Scripts", "python.exe");
            string backendWorkDir = Path.Combine(baseDir, "backend", "src");
            string frontendDir = Path.Combine(baseDir, "frontend");

            if (!File.Exists(backendPython)) {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("Backend venv not found: " + backendPython);
                Console.WriteLine("Run 'uv sync' inside backend/ first.");
                Console.ResetColor();
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey(true);
                return 1;
            }
            if (!Directory.Exists(frontendDir)) {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("Frontend folder not found: " + frontendDir);
                Console.ResetColor();
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey(true);
                return 1;
            }

            Console.ForegroundColor = ConsoleColor.Green;
            Console.WriteLine("Starting backend  -> http://127.0.0.1:8000");
            Console.ResetColor();
            ProcessStartInfo backend = new ProcessStartInfo();
            backend.FileName = "cmd.exe";
            backend.Arguments = "/k \"cd /d \"" + backendWorkDir + "\" && \"" + backendPython + "\" -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000\"";
            backend.UseShellExecute = true;
            backend.WorkingDirectory = backendWorkDir;
            Process b = Process.Start(backend);
            Console.WriteLine("  backend PID: " + (b != null ? b.Id.ToString() : "?"));

            Console.ForegroundColor = ConsoleColor.Green;
            Console.WriteLine("Starting frontend -> http://localhost:5173");
            Console.ResetColor();
            ProcessStartInfo frontend = new ProcessStartInfo();
            frontend.FileName = "cmd.exe";
            frontend.Arguments = "/k \"cd /d \"" + frontendDir + "\" && npm.cmd run dev\"";
            frontend.UseShellExecute = true;
            frontend.WorkingDirectory = frontendDir;
            Process f = Process.Start(frontend);
            Console.WriteLine("  frontend PID: " + (f != null ? f.Id.ToString() : "?"));

            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine();
            Console.WriteLine("Both servers were launched in their own windows.");
            Console.WriteLine("Close those windows to stop them.");
            Console.ResetColor();
            Console.WriteLine();
            Console.WriteLine("Press any key to close this launcher...");
            Console.ReadKey(true);
            return 0;
        } catch (Exception ex) {
            Console.ForegroundColor = ConsoleColor.Red;
            Console.WriteLine("Error: " + ex.ToString());
            Console.ResetColor();
            Console.WriteLine("Press any key to exit...");
            try { Console.ReadKey(true); } catch {}
            return 1;
        }
    }
}
