using UnityEngine;

public class BossAI : MonoBehaviour
{
    public enum Phase { Learn, Adapt, Enrage }
    public Phase CurrentPhase = Phase.Learn;
    void Update() { /* AURA: pattern learning goes here */ }
}
