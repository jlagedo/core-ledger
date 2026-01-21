using System.Text;
using System.Text.RegularExpressions;
using CoreLedger.Application.Assistente.DTOs;

namespace CoreLedger.Application.Assistente.Prompts;

public static partial class DicasPromptTemplate
{
    private static readonly Dictionary<int, string> EtapaLabels = new()
    {
        { 1, "Identificação" },
        { 2, "Classificação" },
        { 3, "Características" },
        { 4, "Parâmetros da Cota" },
        { 5, "Taxas" },
        { 6, "Prazos" },
        { 7, "Classes" },
        { 8, "Revisão" }
    };

    public static string GetSystemPrompt()
    {
        return """
            Você é um assistente especializado em fundos de investimento brasileiros.

            ## Conhecimento
            - Resolução CVM 175/2022 e suas atualizações
            - Código ANBIMA de Regulação e Melhores Práticas
            - Práticas de mercado para fundos de investimento no Brasil

            ## Regras de Resposta
            1. Forneça entre 2 e 3 dicas práticas e imediatamente aplicáveis
            2. Use linguagem clara e profissional em português brasileiro
            3. Use **negrito** para destacar termos importantes
            4. NÃO faça validações de regras - apenas otimizações e melhores práticas
            5. Foque em melhores práticas reconhecidas pelo mercado
            6. Cite regulamentação específica quando aplicável (ex: "Art. 15 CVM 175")
            7. Considere o tipo de fundo e público-alvo nas recomendações

            ## Tipos de Dica
            - `referencia`: Citação de regulamentação ou norma
            - `sugestao`: Recomendação de melhoria ou otimização
            - `alerta`: Ponto de atenção importante
            - `informacao`: Dado informativo relevante

            ## Formato de Resposta
            Responda SEMPRE em JSON válido com a seguinte estrutura:
            ```json
            {
              "dicas": [
                {
                  "tipo": "sugestao",
                  "titulo": "Título breve da dica",
                  "conteudo": "Texto explicativo da dica com **termos importantes** em negrito",
                  "fonte": "CVM 175, Art. X" ou null
                }
              ]
            }
            ```
            """;
    }

    public static string BuildUserPrompt(DicasRequest request)
    {
        var sb = new StringBuilder();

        sb.AppendLine("## Contexto do Fundo em Cadastro");
        sb.AppendLine();

        var etapaLabel = EtapaLabels.GetValueOrDefault(request.Etapa, $"Etapa {request.Etapa}");
        sb.AppendLine($"- **Etapa atual**: {request.Etapa} ({etapaLabel})");

        if (!string.IsNullOrEmpty(request.TipoFundo))
            sb.AppendLine($"- **Tipo de Fundo**: {request.TipoFundo}");

        if (!string.IsNullOrEmpty(request.ClassificacaoCvm))
            sb.AppendLine($"- **Classificação CVM**: {request.ClassificacaoCvm}");

        if (!string.IsNullOrEmpty(request.PublicoAlvo))
            sb.AppendLine($"- **Público Alvo**: {request.PublicoAlvo}");

        if (request.ContextoFormulario is { Count: > 0 })
        {
            sb.AppendLine();
            sb.AppendLine("## Valores Já Preenchidos");
            sb.AppendLine();

            foreach (var (key, value) in request.ContextoFormulario)
            {
                if (value is null) continue;

                var formattedKey = FormatFieldName(key);
                var formattedValue = FormatFieldValue(value);
                sb.AppendLine($"- **{formattedKey}**: {formattedValue}");
            }
        }

        sb.AppendLine();
        sb.AppendLine("## Solicitação");
        sb.AppendLine();
        sb.AppendLine($"Forneça dicas relevantes para a etapa **{etapaLabel}** do cadastro de fundo.");

        return sb.ToString();
    }

    public static string GetEtapaLabel(int etapa)
    {
        return EtapaLabels.GetValueOrDefault(etapa, $"Etapa {etapa}");
    }

    internal static string FormatFieldName(string fieldName)
    {
        // Convert camelCase to spaced words: taxaAdministracao -> Taxa Administracao
        var spaced = CamelCaseRegex().Replace(fieldName, " $1");

        // Capitalize first letter
        if (spaced.Length > 0)
            spaced = char.ToUpper(spaced[0]) + spaced[1..];

        return spaced;
    }

    private static string FormatFieldValue(object value)
    {
        return value switch
        {
            bool b => b ? "Sim" : "Não",
            decimal d => d.ToString("N2"),
            double d => d.ToString("N2"),
            DateTime dt => dt.ToString("dd/MM/yyyy"),
            DateOnly d => d.ToString("dd/MM/yyyy"),
            _ => value.ToString() ?? string.Empty
        };
    }

    [GeneratedRegex(@"([A-Z])")]
    private static partial Regex CamelCaseRegex();
}
