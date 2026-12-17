using UnityEngine;

public static class SaveManager
{
    public static void Save(string key, string json) => PlayerPrefs.SetString(key, json);
    public static string Load(string key) => PlayerPrefs.GetString(key, "{}");
}
