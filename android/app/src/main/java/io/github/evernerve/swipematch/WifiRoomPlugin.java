package io.github.evernerve.swipematch;

import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Collections;
import org.json.JSONException;

/** Lets the web app open a room on this phone. See RoomServer. */
@CapacitorPlugin(name = "WifiRoom")
public class WifiRoomPlugin extends Plugin {

    private RoomServer room;

    /** Opens the room, or returns the one that is already open. */
    @PluginMethod
    public void start(PluginCall call) {
        try {
            String address = address();
            if (address == null) {
                call.reject("Connect this phone to Wi-Fi or turn on its hotspot first.");
                return;
            }
            if (room == null) room = new RoomServer(getContext().getAssets());
            keepScreenOn(true);
            call.resolve(new JSObject().put("url", "http://" + address + ":" + room.port()).put("code", room.code));
        } catch (IOException e) {
            call.reject("The room could not be opened.", e);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        close();
        call.resolve();
    }

    @PluginMethod
    public void add(PluginCall call) {
        try {
            room.add(call.getString("event", ""));
            call.resolve();
        } catch (JSONException | NullPointerException e) {
            call.reject("The room did not accept this.", e);
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        if (room == null) call.reject("The room is closed.");
        else call.resolve(new JSObject().put("events", room.read(call.getInt("from", 0))));
    }

    @Override
    protected void handleOnDestroy() {
        close();
    }

    private void close() {
        if (room == null) return;
        room.close();
        room = null;
        keepScreenOn(false);
    }

    /** Android would put the phone, and with it the room, to sleep. */
    private void keepScreenOn(boolean on) {
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }

    /** This phone's address on the Wi-Fi or on its own hotspot, never the mobile network. */
    private static String address() throws SocketException {
        String found = null;
        for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            String name = network.getName();
            if (!network.isUp() || !name.matches("(wlan|swlan|ap|softap|eth).*")) continue;
            for (InetAddress address : Collections.list(network.getInetAddresses())) {
                if (address instanceof Inet4Address && address.isSiteLocalAddress() && (found == null || name.equals("wlan0"))) {
                    found = address.getHostAddress();
                }
            }
        }
        return found;
    }
}
