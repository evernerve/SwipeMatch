package io.github.evernerve.swipematch;

import android.content.res.AssetManager;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * A small web server for people on the same Wi-Fi. It hands out the app itself and keeps the room:
 * a list of events (someone joined, someone swiped) that every phone reads and adds to.
 * The list lives in memory and is gone when the room ends.
 */
class RoomServer {

    private static final int PORT = 8787;
    private static final int MAX_BODY = 1000;
    private static final int MAX_EVENTS = 20000;
    private static final String LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    final String code;
    private final AssetManager assets;
    private final ServerSocket socket;
    private final List<String> events = new ArrayList<>();
    private final ExecutorService workers = Executors.newFixedThreadPool(16);

    RoomServer(AssetManager assets) throws IOException {
        this.assets = assets;
        SecureRandom random = new SecureRandom();
        StringBuilder letters = new StringBuilder();
        for (int i = 0; i < 6; i++) letters.append(LETTERS.charAt(random.nextInt(LETTERS.length())));
        code = letters.toString();
        socket = open();
        new Thread(this::accept, "room").start();
    }

    int port() {
        return socket.getLocalPort();
    }

    void close() {
        try {
            socket.close();
        } catch (IOException ignored) {}
        workers.shutdownNow();
    }

    synchronized void add(String event) throws JSONException {
        if (event.length() > MAX_BODY || events.size() >= MAX_EVENTS) throw new JSONException("The room is full");
        events.add(new JSONObject(event).toString());
    }

    synchronized String read(int from) {
        return "[" + String.join(",", events.subList(Math.max(0, Math.min(from, events.size())), events.size())) + "]";
    }

    private static ServerSocket open() throws IOException {
        ServerSocket socket = new ServerSocket();
        socket.setReuseAddress(true);
        try {
            socket.bind(new InetSocketAddress(PORT));
        } catch (IOException taken) {
            socket.close();
            socket = new ServerSocket(0);
        }
        return socket;
    }

    private void accept() {
        while (!socket.isClosed()) {
            try {
                Socket guest = socket.accept();
                workers.execute(() -> answer(guest));
            } catch (IOException | java.util.concurrent.RejectedExecutionException closed) {
                // The loop ends once the socket is closed
            }
        }
    }

    private void answer(Socket guest) {
        try (Socket s = guest) {
            s.setSoTimeout(5000);
            InputStream in = new BufferedInputStream(s.getInputStream());
            String[] request = line(in).split(" ");
            if (request.length < 2) return;
            int length = 0;
            for (String header = line(in); !header.isEmpty(); header = line(in)) {
                if (header.toLowerCase().startsWith("content-length:")) length = Integer.parseInt(header.substring(15).trim());
            }
            OutputStream out = s.getOutputStream();
            String[] target = request[1].split("\\?", 2);
            if (target[0].equals("/events")) {
                events(request[0], target.length > 1 ? target[1] : "", in, length, out);
            } else if (!target[0].contains("..")) {
                file(target[0], out);
            }
        } catch (IOException | RuntimeException ignored) {
            // A guest that left or sent nonsense does not disturb the room
        }
    }

    private void events(String method, String query, InputStream in, int length, OutputStream out) throws IOException {
        if (!code.equals(parameter(query, "code"))) {
            send(out, "403 Forbidden", "text/plain", "Wrong code".getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (method.equals("POST")) {
            try {
                if (length < 0 || length > MAX_BODY * 4) throw new JSONException("Too long");
                byte[] body = new byte[length];
                for (int read = 0; read < length; ) {
                    int n = in.read(body, read, length - read);
                    if (n < 0) return;
                    read += n;
                }
                add(new String(body, StandardCharsets.UTF_8));
            } catch (JSONException e) {
                send(out, "400 Bad Request", "text/plain", "Not accepted".getBytes(StandardCharsets.UTF_8));
                return;
            }
        }
        String from = parameter(query, "from");
        send(out, "200 OK", "application/json", read(from == null ? 0 : Integer.parseInt(from)).getBytes(StandardCharsets.UTF_8));
    }

    private void file(String path, OutputStream out) throws IOException {
        boolean page = path.equals("/") || path.equals("/index.html");
        byte[] content;
        try (InputStream in = assets.open("public" + (page ? "/index.html" : path))) {
            ByteArrayOutputStream copy = new ByteArrayOutputStream();
            byte[] part = new byte[16384];
            for (int n; (n = in.read(part)) > 0; ) copy.write(part, 0, n);
            content = copy.toByteArray();
        } catch (IOException missing) {
            send(out, "404 Not Found", "text/plain", new byte[0]);
            return;
        }
        if (page) {
            // Tells the web app that it was opened from a room
            content = new String(content, StandardCharsets.UTF_8)
                .replaceFirst("<head>", "<head><script>window.wifiRoom = true</script>")
                .getBytes(StandardCharsets.UTF_8);
        }
        send(out, "200 OK", type(page ? ".html" : path), content);
    }

    private static void send(OutputStream out, String status, String type, byte[] content) throws IOException {
        String head = "HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + content.length
            + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.US_ASCII));
        out.write(content);
        out.flush();
    }

    private static String type(String path) {
        if (path.endsWith(".html")) return "text/html; charset=utf-8";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static String parameter(String query, String name) {
        for (String pair : query.split("&")) {
            if (pair.startsWith(name + "=")) return pair.substring(name.length() + 1);
        }
        return null;
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder text = new StringBuilder();
        for (int c = in.read(); c != '\n'; c = in.read()) {
            if (c < 0 || text.length() > 8000) throw new IOException("Bad request");
            if (c != '\r') text.append((char) c);
        }
        return text.toString();
    }
}
