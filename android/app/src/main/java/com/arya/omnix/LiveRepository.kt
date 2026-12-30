package com.arya.omnix

import android.content.Context
import android.util.Base64
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

object LiveRepository {
    private const val ENDPOINT = "https://omnix-brain.aryaone4565.workers.dev/live/analyze"

    fun analyse(context: Context, image: File, question: String): String {
        val token = context.getSharedPreferences("omnix_live_auth", Context.MODE_PRIVATE).getString("firebase_id_token", null)
            ?: return "OMNIX could not analyse the screen: sign in to OMNIX in the main app first, then reopen Live."
        return try {
            val bytes = image.readBytes()
            if (bytes.isEmpty() || bytes.size > 4_000_000) return "OMNIX could not analyse the screen: the captured image is empty or too large."
            val body = JSONObject().apply {
                put("question", question.take(2000))
                put("mimeType", "image/jpeg")
                put("image", Base64.encodeToString(bytes, Base64.NO_WRAP))
            }.toString()
            val connection = (URL(ENDPOINT).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 15000
                readTimeout = 35000
                doOutput = true
                setRequestProperty("Authorization", "Bearer $token")
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                setRequestProperty("Accept", "application/json")
            }
            connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            val response = stream.bufferedReader().use { it.readText() }
            connection.disconnect()
            val json = JSONObject(response)
            if (json.has("answer")) json.optString("answer") else "OMNIX could not analyse the screen: " + json.optString("error", "Unknown server error.")
        } catch (error: Exception) {
            "OMNIX could not analyse the screen: " + (error.message ?: "Network error.")
        }
    }
}
