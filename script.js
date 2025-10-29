document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chat-messages');
    const chatButtonsContainer = document.getElementById('chat-buttons');
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');

    // LOJA SALES
    const flow = {
        'welcome': {
            isWelcome: true, 
            message: 'Olá! Você quer: Acompanhar um pedido, fazer uma devolução, ou tirar uma dúvida sobre um produto?', 
            initialText: 'Olá! Seja bem-vindo(a) à **Loja Sales**!',
            options: [
                { text: 'Acompanhar Pedido', next: 'track_order_prompt' },
                { text: 'Devolução', next: 'return_defect_prompt' },
                { text: 'Dúvida Geral', next: 'general_query_subject' }
            ]
        },

        'track_order_prompt': {
            message: 'Seu pedido foi enviado e está a caminho! Deseja receber o link de rastreamento?',
            options: [
                { text: 'Sim', next: 'track_order_yes' },
                { text: 'Não', next: 'track_order_no' }
            ]
        },
        
        'track_order_yes': {
            message: 'Aqui está o link de rastreamento. Mais alguma coisa em que eu possa ajudar?',
            options: [
                { text: 'Sim (Devolução)', next: 'return_defect_prompt' },
                { text: 'Não! (Encerrar)', next: 'end_service_solved' }
            ]
        },
        
        'track_order_no': {
            message: 'Tudo bem. Mais alguma coisa em que eu possa ajudar?',
            options: [
                { text: 'Sim (Devolução)', next: 'return_defect_prompt' },
                { text: 'Não! (Encerrar)', next: 'end_service_solved' }
            ]
        },

        'return_defect_prompt': {
            message: 'Tudo bem. Você recebeu o produto com defeito?',
            options: [
                { text: 'Sim (Produto Defeituoso)', next: 'return_process_start' },
                { text: 'Não', next: 'return_process_start' } // Ambos caminhos levam a iniciar o processo no diagrama
            ]
        },
        
        'return_process_start': {
            message: 'Certo. Vamos abrir o processo de devolução. Você receberá um código de postagem em até 24h úteis. Deseja que eu envie as instruções por e-mail?',
            options: [
                { text: 'Sim (Instruções por E-mail)', next: 'email_instructions_sent' },
                { text: 'Não (Encerrar)', next: 'end_service_solved' } 
            ]
        },
        
        'email_instructions_sent': {
            message: 'Link enviado, aproveite para visualizar nossos outros produtos.',
            options: [
                { text: 'Voltar ao Início', next: 'welcome' } 
            ]
        },

        'general_query_subject': {
            message: 'Sobre qual produto você quer saber?',
            options: [
                { text: 'iPhone 17', next: 'iphone_17_info' },
                { text: 'Dúvida Geral', next: 'welcome' } // Loop de volta ao início
            ]
        },
        
        'iphone_17_info': {
            message: 'O iPhone 17 possui 13 unidades disponíveis. Gostaria do link para ir para a página do produto?',
            options: [
                { text: 'Sim', next: 'product_link_sent' },
                { text: 'Não', next: 'end_service_solved' }
            ]
        },
        
        'product_link_sent': {
            message: 'Link enviado, aproveite para visualizar nossos outros produtos.',
            options: [
                { text: 'Voltar ao Início', next: 'welcome' } 
            ]
        },

        'end_service_solved': {
            message: 'Foi um prazer te atender hoje! Espero que sua experiência com a Loja Nova Era tenha sido ótima. Tenha um excelente dia e volte sempre!',
            options: [
                { text: 'Voltar ao Início', next: 'welcome' }
            ]
        },
        
        'fallback': {
            message: 'Desculpe, não consegui entender o que você quis dizer. Você pode tentar escrever de outra forma? Lembre-se que eu posso te ajudar a **Acompanhar um pedido**, fazer uma **Devolução** ou tirar uma **Dúvida Geral**.'
        }
    };

    let currentState = 'welcome';
    let previousState = 'welcome';
    let chatStarted = false; 

    function processTextFormatting(text) {
        let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        formattedText = formattedText.replace(/\n/g, '<br>');
        
        formattedText = formattedText.replace(
            /\[([^|]+)\|([^\]]+)\]/g, 
            '<a href="$2" target="_blank" class="chat-link">$1</a>'
        );
        
        return formattedText;
    }

    function getIntentByKeywords(text) {
        const lowerText = text.toLowerCase();

        const intentMap = {
            'track_order_prompt': [
                'rastreio', 'rastrear', 'acompanhar', 'pedido', 'onde está', 'envio', 'chegar'
            ],
            
            'return_defect_prompt': [
                'devolução', 'troca', 'defeito', 'estragado', 'quebrado', 'mudar'
            ],
            
            'general_query_subject': [
                'dúvida', 'duvida', 'pergunta', 'saber', 'sobre', 'produto', 'iphone 17', 'específico'
            ],
            
            'end_service_solved': [
                'obrigado', 'consegui', 'resolvido', 'funcionou', 'resolvi', 'tchau', 'encerra', 'valeu', 'vlw', 'tmj', 'nada mais', 'não', 'sim'
            ]
        };

        for (const [intent, keywords] of Object.entries(intentMap)) {
            const found = keywords.some(keyword => lowerText.includes(keyword));
            if (found) {
                return intent; 
            }
        }

        return null; 
    }

    function addMessage(text, sender) {
        if (!chatStarted) {
            chatMessages.innerHTML = '';
            chatStarted = true;
        }

        const container = document.createElement('div');
        container.classList.add('message-container', `${sender}-message`);

        const content = document.createElement('div');
        content.classList.add('message-content');
        
        const bubble = document.createElement('div');
        bubble.classList.add('message-bubble');
        bubble.innerHTML = processTextFormatting(text);

        content.appendChild(bubble);
        container.appendChild(content);
        chatMessages.appendChild(container);
        
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function renderWelcomeScreen(response) {
        chatMessages.innerHTML = `
            <div class="welcome-message">
                <h2 class="bot-name-large">Loja Sales - Assistente</h2>
                <p class="welcome-text">${response.initialText}</p>
            </div>
        `;
        
        renderOptions(response.options); 
        userInput.placeholder = "Pergunte alguma coisa ou escolha uma opção...";
    }

    function renderOptions(options) {
        chatButtonsContainer.innerHTML = '';
        if (options && options.length > 0) {
            options.forEach(option => {
                const button = document.createElement('button');
                button.classList.add('option-button');
                button.textContent = option.text;
                
                button.addEventListener('click', () => {
                    handleOptionClick(option.text, option.next);
                });
                
                chatButtonsContainer.appendChild(button);
            });
        }
    }
    
    function disableOptions() {
        chatButtonsContainer.innerHTML = '';
    }
    

    function startChat() {
        chatMessages.innerHTML = '';
        chatStarted = false;
        currentState = 'welcome';
        previousState = 'welcome';
        renderWelcomeScreen(flow['welcome']);
    }
    
    function handleOptionClick(userText, nextStateId) {
        disableOptions();
        
        if (nextStateId === 'welcome') {
            startChat();
            return;
        }
        
        previousState = currentState;
        
        if (currentState === 'welcome') {
            addMessage(userText, 'user');
        } else {
            addMessage(userText, 'user');
        }
        
        currentState = nextStateId;
        
        setTimeout(() => {
            const nextStep = flow[currentState];
            if (nextStep) {
                handleBotResponse(nextStep);
            } else {
                handleBotResponse(flow['fallback']);
            }
        }, 500);
    }

    function handleBotResponse(response) {
        
        if (response === flow['fallback']) {
            const lastRelevantState = previousState;
            const lastRelevantFlow = flow[lastRelevantState] || flow['welcome']; 
            
            const fallbackMessage = `${flow['fallback'].message}\n\n**Repetindo:** ${lastRelevantFlow.message}`;
            
            addMessage(fallbackMessage, 'bot');
            renderOptions(lastRelevantFlow.options);
            
            currentState = lastRelevantState;
            userInput.focus();
            return; 
        }
        
        addMessage(response.message, 'bot');
        renderOptions(response.options);
        userInput.focus();

        if (currentState === 'end_service_solved' || currentState === 'email_instructions_sent' || currentState === 'product_link_sent') {
             previousState = 'welcome';
        } else {
             previousState = currentState;
        }
    }

    function handleTextSubmission() {
        const text = userInput.value.trim();
        if (!text) return;

        addMessage(text, 'user');
        userInput.value = '';
        disableOptions();
        
        const lowerText = text.toLowerCase();
        
        previousState = currentState;
        
        let handledByContext = false;
        let nextStateId;

        // --- Lógica de Continuação de Fluxo (Sim/Não e Respostas Específicas) ---
        
        // 1. track_order_prompt: "Deseja receber o link de rastreamento?"
        if (currentState === 'track_order_prompt') {
            if (lowerText.includes('sim') || lowerText.includes('quero') || lowerText.includes('rastreamento')) {
                nextStateId = 'track_order_yes';
                handledByContext = true;
            } else if (lowerText.includes('não') || lowerText.includes('nao')) {
                nextStateId = 'track_order_no';
                handledByContext = true;
            }
        }
        
        // 2. return_defect_prompt: "Você recebeu o produto com defeito?"
        else if (currentState === 'return_defect_prompt') {
            if (lowerText.includes('sim') || lowerText.includes('defeito') || lowerText.includes('exatamente')) {
                nextStateId = 'return_process_start';
                handledByContext = true;
            } else if (lowerText.includes('não') || lowerText.includes('nao')) {
                nextStateId = 'return_process_start'; // No diagrama, ambos SIM/NÃO levam a iniciar o processo
                handledByContext = true;
            }
        }

        // 3. return_process_start: "Deseja que eu envie as instruções por e-mail?"
        else if (currentState === 'return_process_start') {
            if (lowerText.includes('sim') || lowerText.includes('email') || lowerText.includes('e-mail')) {
                nextStateId = 'email_instructions_sent';
                handledByContext = true;
            } else if (lowerText.includes('não') || lowerText.includes('nao')) {
                nextStateId = 'end_service_solved';
                handledByContext = true;
            }
        }

        // 4. general_query_subject: "Sobre qual produto você quer saber?"
        else if (currentState === 'general_query_subject') {
            if (lowerText.includes('iphone 17') || lowerText.includes('iphone')) {
                nextStateId = 'iphone_17_info';
                handledByContext = true;
            } else if (lowerText.includes('dúvida') || lowerText.includes('duvida')) {
                nextStateId = 'welcome'; // Dúvida geral volta ao início
                handledByContext = true;
            }
        }
        
        // 5. iphone_17_info: "Gostaria do link para ir para a página do produto?"
        else if (currentState === 'iphone_17_info') {
            if (lowerText.includes('sim') || lowerText.includes('quero') || lowerText.includes('link')) {
                nextStateId = 'product_link_sent';
                handledByContext = true;
            } else if (lowerText.includes('não') || lowerText.includes('nao')) {
                nextStateId = 'end_service_solved';
                handledByContext = true;
            }
        }
        
        let nextFlow;

        if (handledByContext) {
            currentState = nextStateId; 
            nextFlow = flow[currentState];
            
        } else {
            const detectedIntent = getIntentByKeywords(text);
            const greetings = ['oi', 'olá', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'ajuda', 'preciso de ajuda', 'suporte'];
            const isGreeting = greetings.some(g => lowerText.includes(g));

            if (detectedIntent) {
                nextStateId = detectedIntent;
                nextFlow = flow[nextStateId];
                currentState = nextStateId; 
                
            } else if (isGreeting || currentState === 'welcome') {
                nextStateId = 'welcome';
                nextFlow = flow[nextStateId];
                currentState = nextStateId; 
                
            } else {
                nextFlow = flow['fallback'];
            }
        }
        
        // O bot responde
        setTimeout(() => {
            handleBotResponse(nextFlow);
        }, 800);
    }
    

    startChat();

    sendButton.addEventListener('click', handleTextSubmission);

    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); 
            handleTextSubmission();
        }
    });

});