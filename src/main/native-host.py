#!/usr/bin/env python3
"""
Native messaging host for Password Manager browser extension.
This is a placeholder - the actual native messaging is handled by the Electron app.
"""

import sys
import json
import struct

def send_message(message):
    """Send a message to the browser extension."""
    encoded = json.dumps(message).encode('utf-8')
    sys.stdout.buffer.write(struct.pack('<I', len(encoded)))
    sys.stdout.buffer.write(encoded)
    sys.stdout.buffer.flush()

def read_message():
    """Read a message from the browser extension."""
    raw_length = sys.stdin.buffer.read(4)
    if not raw_length:
        return None
    length = struct.unpack('<I', raw_length)[0]
    message = sys.stdin.buffer.read(length).decode('utf-8')
    return json.loads(message)

def main():
    """Main entry point."""
    send_message({
        'type': 'status',
        'message': 'Native messaging host is a placeholder. Use the Electron app.'
    })

if __name__ == '__main__':
    main()
