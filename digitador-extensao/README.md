# ⌨️ Digitador Humano

Extensão para Chrome e Edge que digita um texto, caractere por caractere, no campo selecionado de uma página web.

## Instalação
1. Extraia o ZIP em uma pasta.
2. Acesse `chrome://extensions` ou `edge://extensions`.
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e escolha a pasta.

Se já tinha a versão anterior, remova-a ou clique em recarregar, e atualize as abas abertas.

## Uso
1. Clique no campo onde deseja escrever.
2. Abra a extensão, cole o texto e ajuste a velocidade.
3. Clique em **Iniciar**.

Outra opção é clicar com o botão direito no campo e escolher **Digitar aqui** (usa o texto e os ajustes do popup).

| Atalho | Ação |
|---|---|
| Alt+Shift+Y | Iniciar |
| Alt+Shift+P | Pausar ou continuar |
| Alt+Shift+X | Parar |

Os atalhos podem ser alterados em `chrome://extensions/shortcuts`.

## Recursos
- Velocidade de 30 a 12.000 caracteres por minuto (os valores altos dependem do computador e do site).
- Pausar, continuar e parar, com progresso e tempo estimado.
- Pausa automática quando o campo perde o foco.
- Pausas variáveis e pausas maiores na pontuação.
- Contagem regressiva no ícone da extensão.
- Textos salvos com nome.
- Temas claro e escuro.

## Privacidade
O texto atual e os textos salvos ficam no armazenamento local do navegador, sem criptografia. Não salve senhas.

## Limitações
- Não funciona em páginas internas (`chrome://`) nem na loja de extensões.
- Google Docs e alguns editores ricos podem não aceitar o texto.
- Campos em iframes de outro domínio podem não ser acessíveis.
- Com a aba em segundo plano, o navegador desacelera a digitação.
- Não gera teclas físicas; o texto é inserido por JavaScript.

---
Developed by Hallef Lucas
