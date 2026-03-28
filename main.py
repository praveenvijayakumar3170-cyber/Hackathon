import webview
import threading
import http.server
import socketserver
import os
import sys

PORT = 8089
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# Setup a simple request handler pointing to the current directory
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    # Suppress logging to keep console clean
    def log_message(self, format, *args):
        pass

def start_server():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        httpd.serve_forever()

if __name__ == '__main__':
    # Start the local HTTP server in a daemon thread so it closes when app closes
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()
    
    # Open the application in a native window
    webview.create_window(
        title='OmniGuard - Universal Action Bridge',
        url=f'http://127.0.0.1:{PORT}/index.html',
        width=1200,
        height=850,
        min_size=(800, 600),
        frameless=False,
    )
    
    # Start the webview application loop
    webview.start(gui='edgechromium', debug=True)
