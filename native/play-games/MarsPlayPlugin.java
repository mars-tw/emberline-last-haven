package tw.mars.pgs;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Bound to the host Activity. The web game owns all save parsing and writes. */
@CapacitorPlugin(name = "MarsPlay")
public final class MarsPlayPlugin extends Plugin {
    private PlayHost host;
    private PlayHost startHost() {
        if (host == null) {
            PlayHost candidate = new PlayHost(getActivity());
            candidate.start();
            host = candidate;
        }
        return host;
    }

    @PluginMethod
    public void report(PluginCall call) {
        Integer score = call.getInt("score");
        if (score == null || score < 0) {
            call.reject("Unavailable");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                PlayHost active = startHost();
                if (score > 0) active.report(score.longValue());
                call.resolve();
            } catch (RuntimeException e) {
                call.reject("Unavailable");
            }
        });
    }

    @PluginMethod
    public void menu(PluginCall call) {
        String save = call.getString("save");
        String request = call.getString("request");
        Integer score = call.getInt("score");
        if (save == null || save.length() > 2000000 || request == null ||
                score == null || score < 0) {
            call.reject("Invalid input");
            return;
        }
        Runnable open = () -> {
            try {
                PlayHost active = startHost();
                if (score > 0) active.report(score.longValue());
                active.menu(save, raw -> {
                    JSObject payload = new JSObject();
                    payload.put("request", request);
                    payload.put("save", raw);
                    notifyListeners("restore", payload);
                });
                call.resolve();
            } catch (RuntimeException e) {
                call.reject("Unavailable");
            }
        };
        getActivity().runOnUiThread(open);
    }
}
