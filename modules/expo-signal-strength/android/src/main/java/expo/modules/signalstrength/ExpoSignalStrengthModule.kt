package expo.modules.signalstrength

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import android.content.Context
import android.telephony.TelephonyManager
import android.telephony.SignalStrength
import android.Manifest
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat

class ExpoSignalStrengthModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ExpoSignalStrength")

    AsyncFunction("getSignalStrengthAsync") { promise: Promise ->
      try {
        if (!hasPhonePermission()) {
          promise.reject("PERMISSION_DENIED", "READ_PHONE_STATE permission is required", null)
          return@AsyncFunction
        }

        val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
        
        // Get signal strength (requires API level 17+)
        val signalStrength = telephonyManager.signalStrength
        
        if (signalStrength != null) {
          val result = mapOf(
            "dBm" to getSignalDbm(signalStrength),
            "asu" to getSignalAsu(signalStrength),
            "level" to getSignalLevel(signalStrength),
            "type" to getNetworkType(telephonyManager),
            "timestamp" to System.currentTimeMillis()
          )
          promise.resolve(result)
        } else {
          promise.resolve(null)
        }
      } catch (e: Exception) {
        promise.reject("SIGNAL_ERROR", "Failed to get signal strength: ${e.message}", e)
      }
    }

    AsyncFunction("requestPermissionsAsync") { promise: Promise ->
      try {
        val hasPermission = hasPhonePermission()
        promise.resolve(hasPermission)
      } catch (e: Exception) {
        promise.reject("PERMISSION_ERROR", "Failed to check permissions: ${e.message}", e)
      }
    }
  }

  private fun hasPhonePermission(): Boolean {
    return ContextCompat.checkSelfPermission(
      context,
      Manifest.permission.READ_PHONE_STATE
    ) == PackageManager.PERMISSION_GRANTED
  }

  private fun getSignalDbm(signalStrength: SignalStrength): Int {
    return try {
      // Try to get LTE signal strength first (most common)
      val lteDbm = signalStrength.javaClass.getMethod("getLteDbm").invoke(signalStrength) as Int
      if (lteDbm != Int.MAX_VALUE && lteDbm != 0) return lteDbm

      // Fallback to GSM
      val gsmDbm = signalStrength.javaClass.getMethod("getGsmSignalStrength").invoke(signalStrength) as Int
      if (gsmDbm != 99) return -113 + (2 * gsmDbm) // Convert ASU to dBm

      // Last resort - try CDMA
      val cdmaDbm = signalStrength.javaClass.getMethod("getCdmaDbm").invoke(signalStrength) as Int
      if (cdmaDbm != Int.MAX_VALUE) return cdmaDbm

      -999 // No signal
    } catch (e: Exception) {
      -999 // Error getting signal
    }
  }

  private fun getSignalAsu(signalStrength: SignalStrength): Int {
    return try {
      val gsmSignalStrength = signalStrength.javaClass.getMethod("getGsmSignalStrength").invoke(signalStrength) as Int
      if (gsmSignalStrength != 99) gsmSignalStrength else 0
    } catch (e: Exception) {
      0
    }
  }

  private fun getSignalLevel(signalStrength: SignalStrength): Int {
    return try {
      val level = signalStrength.javaClass.getMethod("getLevel").invoke(signalStrength) as Int
      level
    } catch (e: Exception) {
      0
    }
  }

  private fun getNetworkType(telephonyManager: TelephonyManager): String {
    return try {
      when (telephonyManager.networkType) {
        TelephonyManager.NETWORK_TYPE_LTE -> "LTE"
        TelephonyManager.NETWORK_TYPE_NR -> "NR"
        TelephonyManager.NETWORK_TYPE_UMTS,
        TelephonyManager.NETWORK_TYPE_HSDPA,
        TelephonyManager.NETWORK_TYPE_HSUPA,
        TelephonyManager.NETWORK_TYPE_HSPA,
        TelephonyManager.NETWORK_TYPE_HSPAP -> "3G"
        TelephonyManager.NETWORK_TYPE_GPRS,
        TelephonyManager.NETWORK_TYPE_EDGE,
        TelephonyManager.NETWORK_TYPE_CDMA,
        TelephonyManager.NETWORK_TYPE_1xRTT -> "2G"
        else -> "UNKNOWN"
      }
    } catch (e: Exception) {
      "UNKNOWN"
    }
  }
}