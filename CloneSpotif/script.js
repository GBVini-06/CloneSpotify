const CLIENT_ID = 'fdda2f2792eb4730b9abadd5bba1bc93'; 
const REDIRECT_URI = 'http://127.0.0.1:5500/'; 

// --- FUNÇÕES DE SEGURANÇA ---
function generateRandomString(length) {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < length; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

async function generateCodeChallenge(codeVerifier) {
    const encoder = new TextEncoder();
    const data = encoder.encode(codeVerifier);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode.apply(null, [...new Uint8Array(digest)]))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

// --- 1. LOGIN ---
document.getElementById('btn-login').addEventListener('click', async () => {
    const codeVerifier = generateRandomString(128);
    window.localStorage.setItem('code_verifier', codeVerifier);
    const codeChallenge = await generateCodeChallenge(codeVerifier);
    
    // URL OFICIAL DE LOGIN DO SPOTIFY
    const authUrl = new URL('https://accounts.spotify.com/authorize');
    authUrl.searchParams.append('client_id', CLIENT_ID);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('redirect_uri', REDIRECT_URI);
    authUrl.searchParams.append('scope', 'user-read-private user-read-email');
    authUrl.searchParams.append('code_challenge_method', 'S256');
    authUrl.searchParams.append('code_challenge', codeChallenge);

    window.location.href = authUrl.toString();
});

// --- 2. PEGAR O TOKEN ---
async function lidarComRetornoDoLogin() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    
    if (code) {
        window.history.replaceState({}, document.title, "/");
        document.getElementById('btn-login').style.display = 'none';
        
        const codeVerifier = window.localStorage.getItem('code_verifier');
        const body = new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: REDIRECT_URI,
            code_verifier: codeVerifier,
        });

        try {
            // URL OFICIAL DE TOKEN DO SPOTIFY
            const response = await fetch('https://accounts.spotify.com/api/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body
            });
            const data = await response.json();
            
            if (data.access_token) {
                buscarPlaylistTopBrasil(data.access_token);
            }
        } catch (error) {
            console.error('Erro ao pegar token:', error);
        }
    }
}

// --- 3. BUSCAR AS MÚSICAS ---
async function buscarPlaylistTopBrasil(token) {
    const playlistId = '37i9dQZEVXbMXbN3EUUhlg'; 
    try {
        // URL OFICIAL DA API (Agora com o $ corrigido na variável!)
        const apiUrl = `https://api.spotify.com/v1/playlists/${playlistId}`;
        
        const response = await fetch(apiUrl, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        
        if (data.error) {
            console.error("Erro na API:", data.error.message);
            return;
        }

        renderizarMusicas(data.tracks.items);
    } catch (error) {
        console.error('Erro ao buscar músicas:', error);
    }
}

// --- 4. RENDERIZAR NA TELA ---
function renderizarMusicas(items) {
    const container = document.getElementById('lista-musicas');
    const player = document.getElementById('audio-player');
    const trackNameDisplay = document.getElementById('track-name');

    container.innerHTML = '';

    items.forEach(item => {
        const track = item.track;
        if (track && track.preview_url) {
            const div = document.createElement('div');
            div.className = 'musica';
            const imagemUrl = track.album.images[2]?.url || ''; 

            div.innerHTML = `
                <img src="${imagemUrl}" alt="Capa">
                <div>
                    <p style="margin: 0; font-weight: bold;">${track.name}</p>
                    <p style="margin: 5px 0 0 0; font-size: 14px; color: #b3b3b3;">${track.artists[0].name}</p>
                </div>
            `;

            div.addEventListener('click', () => {
                player.src = track.preview_url;
                trackNameDisplay.textContent = `Tocando: ${track.name}`;
                player.play();
            });

            container.appendChild(div);
        }
    });
}

// Inicia a verificação quando a página carrega
lidarComRetornoDoLogin();