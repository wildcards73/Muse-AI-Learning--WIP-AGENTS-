using System.Collections.Generic;
using UnityEngine;

public class InventorySystem : MonoBehaviour
{
    private readonly List<string> _items = new();
    public void Add(string item) => _items.Add(item);
    public bool Remove(string item) => _items.Remove(item);
    public int Count => _items.Count;
}
