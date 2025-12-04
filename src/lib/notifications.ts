/**
 * Handles sending desktop notifications and placeholder urgent alerts.
 */
import { toast } from "@/hooks/use-toast";

/**
 * Checks if the Notification API is supported and if permission has been granted.
 * If not granted, it requests permission from the user.
 * @returns {Promise<boolean>} - True if notifications can be sent, false otherwise.
 */
async function checkNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    console.warn("This browser does not support desktop notification");
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      return true;
    }
  }
  
  // If permission is denied or the user dismissed the request, we can't send notifications.
  return false;
}

/**
 * Sends a desktop notification if permission is granted.
 * @param {string} title - The title of the notification.
 * @param {NotificationOptions} options - The body and other options for the notification.
 */
export async function sendDesktopNotification(title: string, options?: NotificationOptions): Promise<void> {
  const hasPermission = await checkNotificationPermission();

  if (hasPermission) {
    new Notification(title, {
      ...options,
      icon: '/logo-icon.png' // Optional: Add a path to an icon
    });
  }
}


interface UrgentNotificationPayload {
    residentName: string;
    status: 'anormal' | 'atencion';
    details: string;
    nurseName: string;
}

const playAlertSound = () => {
    try {
        // Reference the sound file from its public path
        const audio = new Audio('/alert-sound.mp3');
        audio.play().catch(error => console.error("Audio playback failed:", error));
    } catch (error) {
        console.error("Failed to create audio object:", error);
    }
}

/**
 * Placeholder function for sending urgent notifications via external services.
 * In this version, it triggers a highly visible toast notification within the app
 * and plays a sound as a secure, client-side alternative.
 * 
 * @param {UrgentNotificationPayload} payload - The data for the notification.
 */
export async function sendUrgentNotification(payload: UrgentNotificationPayload): Promise<void> {
    const title = `ALERTA: ${payload.residentName} - ${payload.status.toUpperCase()}`;
    const description = `Detalles: ${payload.details}. Registrado por ${payload.nurseName}.`;

    // Play a sound for critical alerts
    if(payload.status === 'anormal') {
      playAlertSound();
    }

    // Use the toast system to create a highly visible, persistent alert.
    toast({
        variant: "destructive",
        title: title,
        description: description,
        duration: Infinity, // Make it stay until the user closes it
    });

    const consoleMessage = `
    -------------------------------------------------
    ** URGENT NOTIFICATION (UI Alert Triggered) **
    
    This simulates an urgent alert that would be sent via SMS/WhatsApp.
    A developer can integrate a real notification service here in the future
    by replacing the 'toast' call with an API call to a secure backend.

    File to edit: src/lib/notifications.ts -> sendUrgentNotification()
    -------------------------------------------------
    `;
    console.log(consoleMessage, payload);
}
