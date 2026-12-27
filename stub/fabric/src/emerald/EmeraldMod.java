package emerald;

import net.fabricmc.api.ClientModInitializer;

public final class EmeraldMod implements ClientModInitializer {
    private static boolean launched;

    @Override
    public synchronized void onInitializeClient() {
        if (launched) return;
        launched = true;
        Thread thread = new Thread(() -> {
            try {
                new EmeraldAgent().start();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }, "Emerald-Agent");
        thread.setDaemon(true);
        thread.start();
    }
}
