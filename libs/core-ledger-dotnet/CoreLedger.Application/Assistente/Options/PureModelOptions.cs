namespace CoreLedger.Application.Assistente.Options;

public class PureModelOptions
{
    public const string Section = "Assistente:PureModel";

    public bool Enabled { get; init; } = true;
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public int MaxDicas { get; init; } = 3;
}
