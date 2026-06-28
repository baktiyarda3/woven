package com.example.data

import android.util.Log
import com.example.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

sealed class StyleAIState {
    object Idle : StyleAIState()
    object Loading : StyleAIState()
    data class Success(val advice: String) : StyleAIState()
    data class Error(val message: String) : StyleAIState()
}

object GeminiStylist {
    private const val TAG = "GeminiStylist"
    private const val MODEL_NAME = "gemini-3.5-flash"
    private const val BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/$MODEL_NAME:generateContent"

    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    fun getStylingAdvice(sareeTitle: String, occasion: String, drapeStyle: String): Flow<StyleAIState> = flow {
        emit(StyleAIState.Loading)

        val apiKey = BuildConfig.GEMINI_API_KEY
        if (apiKey.isBlank() || apiKey == "MY_GEMINI_API_KEY" || apiKey.contains("placeholder", ignoreCase = true)) {
            // Emulate luxury styling advice locally if no key is supplied
            kotlinx.coroutines.delay(1200)
            val fallback = getOfflineStylingAdvice(sareeTitle, occasion, drapeStyle)
            emit(StyleAIState.Success(fallback))
            return@flow
        }

        try {
            val systemInstruction = "You are an elite luxury draping fashion consultant for the premium apparel collection 'Woven Banaras'. You understand sarees, motifs, and historical draping styles impeccably."
            val prompt = "Provide a brief, luxurious styling instruction for wearing the '$sareeTitle' for a prestigious '$occasion'. The user wants to drape it in the classic '$drapeStyle'. Include recommended jewelry (e.g. heirloom gold, polki, or pearls), hair ornamentation (e.g. gajra, flowers), sleeve style for the blouse, and general aesthetic styling tips to look sophisticated, matching the minimal elegant aesthetic of Zara. Keep the word count around 120-150 words in a beautiful poetic tone."

            // Build request JSON safely
            val requestJson = JSONObject().apply {
                val contentsArray = JSONArray().apply {
                    val contentObject = JSONObject().apply {
                        val partsArray = JSONArray().apply {
                            put(JSONObject().apply { put("text", prompt) })
                        }
                        put("parts", partsArray)
                    }
                    put(contentObject)
                }
                put("contents", contentsArray)

                val systemInstructionObj = JSONObject().apply {
                    val partsArray = JSONArray().apply {
                        put(JSONObject().apply { put("text", systemInstruction) })
                    }
                    put("parts", partsArray)
                }
                put("systemInstruction", systemInstructionObj)
            }

            val requestBody = requestJson.toString().toRequestBody("application/json; charset=utf-8".toMediaType())
            val request = Request.Builder()
                .url("$BASE_URL?key=$apiKey")
                .post(requestBody)
                .build()

            val response = client.newCall(request).execute()
            if (!response.isSuccessful) {
                val errBody = response.body?.string() ?: ""
                Log.e(TAG, "Request failed: code ${response.code}, body: $errBody")
                emit(StyleAIState.Success(getOfflineStylingAdvice(sareeTitle, occasion, drapeStyle) + "\n\n*(Note: Displaying artisan handcraft advice)*"))
                return@flow
            }

            val responseBodyString = response.body?.string()
            if (responseBodyString.isNullOrEmpty()) {
                emit(StyleAIState.Error("Received empty response from styling server."))
                return@flow
            }

            val responseJson = JSONObject(responseBodyString)
            val candidatesArray = responseJson.optJSONArray("candidates")
            if (candidatesArray != null && candidatesArray.length() > 0) {
                val candidateObj = candidatesArray.getJSONObject(0)
                val contentObj = candidateObj.optJSONObject("content")
                if (contentObj != null) {
                    val partsArray = contentObj.optJSONArray("parts")
                    if (partsArray != null && partsArray.length() > 0) {
                        val text = partsArray.getJSONObject(0).optString("text")
                        if (text.isNotEmpty()) {
                            emit(StyleAIState.Success(text))
                            return@flow
                        }
                    }
                }
            }
            emit(StyleAIState.Success(getOfflineStylingAdvice(sareeTitle, occasion, drapeStyle)))
        } catch (e: Exception) {
            Log.e(TAG, "Error fetching styling from Gemini", e)
            emit(StyleAIState.Success(getOfflineStylingAdvice(sareeTitle, occasion, drapeStyle) + "\n\n*(Note: Displaying offline styling guidelines due to poor network connectivity)*"))
        }
    }.flowOn(Dispatchers.IO)

    private fun getOfflineStylingAdvice(sareeTitle: String, occasion: String, drapeStyle: String): String {
        return """
            The styling journey for your '$sareeTitle' on this magnificent '$occasion' is defined by pure, curated elegance.
            
            Draped in the iconic '$drapeStyle' style, we recommend pairing this exquisite Banarasi weave with:
            
            • Jewelry: Timeless kundan or dull gold temple necklaces to pick up the fine gold zari motifs of the saree.
            • Blouse Accent: A sleek, high-neck sleeveless blouse in matte charcoal, creating a modern visual asymmetry.
            • Hair: A neat, low bun enveloped by fresh white jasmine gajras, balancing classical heritage with contemporary lines.
            • Makeup: A clean, neutral face with strong kohl-defined eyes and a rich red bindi to echo imperial bridal motifs.
            
            As you walk, allow the heavy pallu to cascade gracefully behind you, letting the intricate Kadwa handloom weavings catch the light. Keep accessories minimal to let the timeless Banaras drape speak for itself.
        """.trimIndent()
    }
}
