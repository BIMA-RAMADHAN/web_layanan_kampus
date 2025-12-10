document.addEventListener('DOMContentLoaded', () => {

    // ===================================================================================
    // FIREBASE INITIALIZATION
    // ===================================================================================
    // GANTI DENGAN KONFIGURASI FIREBASE ANDA SENDIRI
    const firebaseConfig = {
  apiKey: "AIzaSyAIlhLrRvrdU_G7dtLj9NcjWUPi2O4C7_M",
  authDomain: "smartcampus-bb29d.firebaseapp.com",
  projectId: "smartcampus-bb29d",
  storageBucket: "smartcampus-bb29d.firebasestorage.app",
  messagingSenderId: "94938639519",
  appId: "1:94938639519:web:f57fb5540677b3a00d46aa",
  measurementId: "G-NLMN8CGNE9"
};

    // Initialize Firebase
    const app = firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth();

    // ===================================================================================
    // STATE MANAGEMENT
    // ===================================================================================
    let state = {
        currentPage: 'landing',
        currentUser: null, // Diisi oleh Firebase Auth
        tasks: [],
        materials: [],
        posts: [],
    };

    // ===================================================================================
    // HELPER FUNCTIONS
    // ===================================================================================
    const formatDate = (dateString) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    // ===================================================================================
    // DOM ELEMENTS
    // ===================================================================================
    const pages = {
        landing: document.getElementById('page-landing'),
        register: document.getElementById('page-register'),
        login: document.getElementById('page-login'),
        app: document.getElementById('page-app'),
    };
    const tabs = {
        dashboard: document.getElementById('tab-dashboard'),
        tasks: document.getElementById('tab-tasks'),
        materials: document.getElementById('tab-materials'),
        market: document.getElementById('tab-market'),
        profile: document.getElementById('tab-profile'),
    };

    // ===================================================================================
    // PAGE & TAB NAVIGATION
    // ===================================================================================
    const navigateTo = (pageName) => {
        Object.values(pages).forEach(p => p.style.display = 'none');
        if (pages[pageName]) {
            pages[pageName].style.display = 'flex';
        }
    };

    const showTab = (tabName) => {
        Object.values(tabs).forEach(t => t.style.display = 'none');
        if (tabs[tabName]) {
            tabs[tabName].style.display = 'block';
        }
        document.querySelectorAll('.nav-button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
    };

    // ===================================================================================
    // RENDERING FUNCTIONS
    // ===================================================================================
    const renderDashboard = () => {
        const upcomingList = document.getElementById('upcoming-tasks-list');
        upcomingList.innerHTML = '';
        const upcoming = state.tasks
            .filter(t => !t.done)
            .sort((a, b) => new Date(a.due) - new Date(b.due))
            .slice(0, 5);

        if (upcoming.length === 0) {
            upcomingList.innerHTML = '<li>Tidak ada tugas mendatang.</li>';
            return;
        }
        upcoming.forEach(task => {
            const li = document.createElement('li');
            li.innerHTML = `<div><div class="task-title">${task.title}</div><div class="task-due">Due: ${formatDate(task.due)}</div></div><div class="task-course">${task.course || 'Umum'}</div>`;
            upcomingList.appendChild(li);
        });
    };

    const renderTasks = () => {
        const tasksList = document.getElementById('tasks-list');
        tasksList.innerHTML = '';
        state.tasks.forEach(task => {
            const li = document.createElement('li');
            li.dataset.id = task.id;
            li.innerHTML = `<div class="item-info"><div class="title ${task.done ? 'done' : ''}">${task.title}</div><div class="details">${task.course || ''} &mdash; Due: ${formatDate(task.due)}</div>${task.note ? `<div class="note">${task.note}</div>` : ''}</div><div class="item-actions"><button class="toggle-done">${task.done ? 'Undo' : 'Selesai'}</button><button class="edit">Edit</button><button class="remove">Hapus</button></div>`;
            tasksList.appendChild(li);
        });
    };

    const renderMaterials = () => {
        const materialsList = document.getElementById('materials-list');
        materialsList.innerHTML = '';
        state.materials.forEach(mat => {
            const li = document.createElement('li');
            li.dataset.id = mat.id;
            li.innerHTML = `<div class="item-info"><div class="title">${mat.title}</div><div class="details">${mat.course || 'Umum'}</div>${mat.link ? `<a href="${mat.link}" target="_blank" rel="noopener noreferrer" class="link">Lihat File</a>` : ''}</div><div class="item-actions"><button class="remove">Hapus</button></div>`;
            materialsList.appendChild(li);
        });
    };

    const renderMarketplace = () => {
        const postsList = document.getElementById('posts-list');
        postsList.innerHTML = '';
        if (state.posts.length === 0) {
            postsList.innerHTML = '<p>Belum ada postingan. Jadilah yang pertama!</p>';
            return;
        }
        state.posts.forEach(post => {
            const postCard = document.createElement('div');
            postCard.className = 'post-card';
            postCard.dataset.id = post.id;
            const deleteButtonHTML = (state.currentUser && post.authorId === state.currentUser.uid) ?
                `<button class="delete-post-btn" data-id="${post.id}">Hapus</button>` : '';
            postCard.innerHTML = `
                <div class="category">${post.category}</div>
                <h3 class="title">${post.title}</h3>
                <div class="price">Rp ${Number(post.price).toLocaleString('id-ID')}</div>
                <p class="description">${post.description}</p>
                <div class="post-contact-info">Hubungi: <strong>${post.contact}</strong></div>
                <div class="post-card-footer">
                    <span>Oleh: <strong>${post.author}</strong></span>
                    ${deleteButtonHTML}
                </div>`;
            postsList.appendChild(postCard);
        });
    };

    // ===================================================================================
    // FIREBASE AUTHENTICATION MANAGER
    // ===================================================================================
    auth.onAuthStateChanged(user => {
        if (user) {
            state.currentUser = user;
            document.getElementById('profile-username').textContent = user.email;
            document.getElementById('welcome-message').textContent = `Halo, ${user.email}!`;
            listenToData();
            navigateTo('app');
            showTab('dashboard');
        } else {
            state.currentUser = null;
            navigateTo('landing');
            stopListeningToData();
        }
    });

    const registerForm = document.getElementById('register-form');
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('register-username').value; // Input ini sekarang untuk email
        const password = document.getElementById('register-password').value;
        auth.createUserWithEmailAndPassword(email, password)
            .then(() => {
                alert('Registrasi berhasil! Silakan login.');
                navigateTo('login');
                registerForm.reset();
            })
            .catch(error => alert(error.message));
    });

    const loginForm = document.getElementById('login-form');
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-username').value; // Input ini sekarang untuk email
        const password = document.getElementById('login-password').value;
        auth.signInWithEmailAndPassword(email, password)
            .then(() => loginForm.reset())
            .catch(error => alert(error.message));
    });

    document.getElementById('logout-button').addEventListener('click', () => {
        auth.signOut();
    });

    // ===================================================================================
    // FIREBASE FIRESTORE LISTENERS
    // ===================================================================================
    let tasksListener, materialsListener, postsListener;

    function listenToData() {
        // Hentikan listener lama jika ada untuk mencegah duplikasi
        stopListeningToData();

        console.log("Mencoba mengambil tugas untuk UID:", state.currentUser.uid);

        // Listener untuk Tugas (Tasks) milik pengguna
        tasksListener = db.collection("tasks").where("uid", "==", state.currentUser.uid)
            .orderBy("due", "desc")
            .onSnapshot(snapshot => {

            console.log("Snapshot diterima!", snapshot);
            console.log("Jumlah tugas yang ditemukan:", snapshot.size);

                state.tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderTasks();
                renderDashboard();
            });

        // Listener untuk Materi (Materials) milik pengguna
        materialsListener = db.collection("materials").where("uid", "==", state.currentUser.uid)
            .onSnapshot(snapshot => {
                state.materials = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderMaterials();
            });

        // Listener untuk Postingan (Posts) di Marketplace
        postsListener = db.collection("posts").orderBy("postedDate", "desc")
            .onSnapshot(snapshot => {
                state.posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderMarketplace();
            });
    }

    function stopListeningToData() {
        if (tasksListener) tasksListener();
        if (materialsListener) materialsListener();
        if (postsListener) postsListener();
    }

    // ===================================================================================
    // FEATURE MANAGERS (sekarang terhubung ke Firestore)
    // ===================================================================================

    // --- Tasks Manager ---
    const taskForm = document.getElementById('task-form');
    taskForm.addEventListener('submit', e => {
        e.preventDefault();
        const taskData = {
            title: document.getElementById('task-title').value,
            course: document.getElementById('task-course').value,
            due: document.getElementById('task-due').value,
            note: document.getElementById('task-note').value,
            done: false,
            uid: state.currentUser.uid
        };
        db.collection("tasks").add(taskData).then(() => taskForm.reset());
    });
    document.getElementById('tasks-list').addEventListener('click', e => {
        const li = e.target.closest('li');
        if (!li) return;
        const taskId = li.dataset.id;
        if (e.target.matches('.remove')) {
            db.collection("tasks").doc(taskId).delete();
        }
        if (e.target.matches('.toggle-done')) {
            const task = state.tasks.find(t => t.id === taskId);
            db.collection("tasks").doc(taskId).update({ done: !task.done });
        }
    });

    // --- Materials Manager ---
    const materialForm = document.getElementById('material-form');
    materialForm.addEventListener('submit', e => {
        e.preventDefault();
        const materialData = {
            title: document.getElementById('material-title').value,
            course: document.getElementById('material-course').value,
            link: document.getElementById('material-link').value,
            uid: state.currentUser.uid
        };
        db.collection("materials").add(materialData).then(() => materialForm.reset());
    });
    document.getElementById('materials-list').addEventListener('click', e => {
        const li = e.target.closest('li');
        if (e.target.matches('.remove') && li) {
            db.collection("materials").doc(li.dataset.id).delete();
        }
    });

    // --- Marketplace Manager ---
    const postForm = document.getElementById('post-form');
    postForm.addEventListener('submit', e => {
        e.preventDefault();
        const postData = {
            title: document.getElementById('post-title').value,
            description: document.getElementById('post-description').value,
            price: document.getElementById('post-price').value,
            contact: document.getElementById('post-contact').value,
            category: document.getElementById('post-category').value,
            author: state.currentUser.email,
            authorId: state.currentUser.uid,
            postedDate: new Date().toISOString()
        };
        db.collection("posts").add(postData).then(() => postForm.reset());
    });
    document.getElementById('posts-list').addEventListener('click', e => {
        if (e.target.matches('.delete-post-btn')) {
            db.collection("posts").doc(e.target.dataset.id).delete();
        }
    });

    // --- General Navigation Listeners ---
    document.getElementById('goto-login').addEventListener('click', () => navigateTo('login'));
    document.getElementById('goto-register').addEventListener('click', () => navigateTo('register'));
    document.getElementById('switch-to-login').addEventListener('click', () => navigateTo('login'));
    document.getElementById('switch-to-register').addEventListener('click', () => navigateTo('register'));
    document.querySelector('nav').addEventListener('click', (e) => {
        if (e.target.matches('.nav-button')) {
            showTab(e.target.dataset.tab);
        }
    });
    document.querySelector('.quick-cards').addEventListener('click', e => {
        const targetCard = e.target.closest('.quick-card');
        if (targetCard) {
            showTab(targetCard.dataset.tabTarget);
        }
    });
    
    // --- Initial Load ---
    document.getElementById('footer-year').textContent = new Date().getFullYear();
    navigateTo('landing'); // Aplikasi akan menunggu status otentikasi sebelum melanjutkan
});