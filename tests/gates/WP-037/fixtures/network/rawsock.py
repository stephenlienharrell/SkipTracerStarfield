"""POSITIVE CONTROL for leaf-wp-037.1:G15 (never run): opens a raw socket to another host."""
import socket

s = socket.create_connection(("192.0.2.10", 443))
