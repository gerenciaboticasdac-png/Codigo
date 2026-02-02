Add-Type @'
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
}
'@
$callback = [Win32+EnumWindowsProc] {
    param($hwnd, $lparam)
    $title = New-Object System.Text.StringBuilder 256
    [Win32]::GetWindowText($hwnd, $title, 256)
    if ($title.ToString() -like '*codigo rojo*' -or $title.ToString() -like '*DR.PRONTO*') {
        [Win32]::SetForegroundWindow($hwnd)
        [Win32]::ShowWindow($hwnd, 3)  # SW_MAXIMIZE
        Write-Host "Maximized window: $($title.ToString())"
    }
    return $true
}
[Win32]::EnumWindows($callback, 0)