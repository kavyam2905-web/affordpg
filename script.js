// INITIALIZE DATABASE CONNECTION
// Replace these with your actual keys from your Supabase Project Settings > API
const SUPABASE_URL = "YOUR_SUPABASE_URL_HERE"; 
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY_HERE";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let currentUser = null;

// Track active sessions instantly on window initialization load
window.onload = async () => {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
        showDashboard(user);
    }
    fetchAndDisplayListings();
};

// EXTERNAL OWNER ACCOUNT REGISTRATION
async function signup() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorEl = document.getElementById('auth-error');
    if (errorEl) errorEl.innerText = "";

    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) {
        if (errorEl) errorEl.innerText = error.message;
    } else {
        alert("Registration successful! You are now logged in.");
        showDashboard(data.user);
    }
}

// EXTERNAL OWNER LOGIN
async function login() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorEl = document.getElementById('auth-error');
    if (errorEl) errorEl.innerText = "";

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
        if (errorEl) errorEl.innerText = error.message;
    } else {
        showDashboard(data.user);
    }
}

// OWNER DISCONNECT LOGOUT
async function logout() {
    await supabaseClient.auth.signOut();
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('upload-section').style.display = 'none';
    document.getElementById('logout-btn').style.display = 'none';
    currentUser = null;
}

function showDashboard(user) {
    currentUser = user;
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('upload-section').style.display = 'block';
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'block';
}

// SECURE FILE STORAGE TRANSFER HANDLER
async function uploadImageFile(fileInputId, folderName) {
    const fileInput = document.getElementById(fileInputId);
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) return [];

    let urls = [];
    for (let file of fileInput.files) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${folderName}/${fileName}`;

        const { error: uploadError } = await supabaseClient.storage
            .from('pg-photos')
            .upload(filePath, file);

        if (uploadError) {
            console.error(uploadError);
            throw new Error(`Failed to upload file: ${file.name}`);
        }

        const { data } = supabaseClient.storage.from('pg-photos').getPublicUrl(filePath);
        urls.push(data.publicUrl);
    }
    return urls;
}

// SUBMIT COMPONENT STRUCTURAL AGGREGATION
async function handleFormSubmit(event) {
    event.preventDefault();
    const statusEl = document.getElementById('upload-status');
    const submitBtn = document.getElementById('submit-btn');
    
    if (statusEl) statusEl.innerText = "Uploading real text parameters and files securely...";
    if (submitBtn) submitBtn.disabled = true;

    try {
        const ownerPhotoUrls = await uploadImageFile('owner-photo', 'owners');
        const pgPhotoUrls = await uploadImageFile('pg-photos', 'pgs');

        const name = document.getElementById('pg-name').value;
        const price = document.getElementById('pg-price').value;
        const location = document.getElementById('pg-location').value;

        const { error } = await supabaseClient
            .from('listings')
            .insert([
                { 
                    owner_id: currentUser.id, 
                    title: name, 
                    price: price, 
                    location: location,
                    owner_img: ownerPhotoUrls[0] || '',
                    pg_imgs: pgPhotoUrls 
                }
            ]);

        if (error) throw error;

        if (statusEl) statusEl.innerText = "✅ Listing posted successfully!";
        document.getElementById('pg-form').reset();
        fetchAndDisplayListings();

    } catch (err) {
        if (statusEl) statusEl.innerText = `❌ Error: ${err.message}`;
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

// READ AND ARRANGE DATA ITEMS FROM LIVE STORAGE GRID
async function fetchAndDisplayListings() {
    const gallery = document.getElementById('listings-gallery');
    if (!gallery) return;
    
    const { data: listings, error } = await supabaseClient
        .from('listings')
        .select('*')
        .order('created_at', { ascending: false });

    if (error || !listings || listings.length === 0) {
        gallery.innerHTML = "<p class='no-listings'>No real PG listings posted yet. Log in above to be the first!</p>";
        return;
    }

    gallery.innerHTML = listings.map(item => `
        <div class="pg-card">
            <div class="owner-badge">
                <img src="${item.owner_img}" alt="Owner Profile" class="owner-avatar">
                <span>Verified Owner</span>
            </div>
            <div class="pg-image-container">
                <img src="${item.pg_imgs[0]}" alt="Real PG Image" class="main-pg-img">
            </div>
            <div class="pg-info">
                <h3>${item.title}</h3>
                <p class="price"><strong>${item.price}</strong></p>
                <p class="loc">📍 ${item.location}</p>
            </div>
        </div>
    `).join('');
}