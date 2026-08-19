import { initializeApp } from
    "https://www.gstatic.com/firebasejs/12.17.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from
    "https://www.gstatic.com/firebasejs/12.17.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    doc,
    query,
    where,
    orderBy,
    serverTimestamp
} from
    "https://www.gstatic.com/firebasejs/12.17.0/firebase-firestore.js";


// =====================================================
// 1. FIREBASE CONFIGURATION
// =====================================================

// Replace these values with YOUR Firebase configuration.

const firebaseConfig = {
  apiKey: "AIzaSyBIvLbB6xJQuY-PHxCxX4QremTgyVEwwGA",
  authDomain: "cloud-notes-manager-d7cf3.firebaseapp.com",
  projectId: "cloud-notes-manager-d7cf3",
  storageBucket: "cloud-notes-manager-d7cf3.firebasestorage.app",
  messagingSenderId: "639772451895",
  appId: "1:639772451895:web:f1d832546deacd7a574bb2"
};

// =====================================================
// 2. INITIALIZE FIREBASE
// =====================================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);


// =====================================================
// 3. GET HTML ELEMENTS
// =====================================================

const loginSection =
    document.getElementById("loginSection");

const notesSection =
    document.getElementById("notesSection");

const emailInput =
    document.getElementById("email");

const passwordInput =
    document.getElementById("password");

const loginBtn =
    document.getElementById("loginBtn");

const registerBtn =
    document.getElementById("registerBtn");

const logoutBtn =
    document.getElementById("logoutBtn");

const authMessage =
    document.getElementById("authMessage");

const newNoteBtn =
    document.getElementById("newNoteBtn");

const noteModal =
    document.getElementById("noteModal");

const modalTitle =
    document.getElementById("modalTitle");

const noteTitle =
    document.getElementById("noteTitle");

const noteContent =
    document.getElementById("noteContent");

const saveNoteBtn =
    document.getElementById("saveNoteBtn");

const cancelBtn =
    document.getElementById("cancelBtn");

const notesContainer =
    document.getElementById("notesContainer");

const searchInput =
    document.getElementById("searchInput");


// =====================================================
// 4. VARIABLES
// =====================================================

let currentUser = null;

let editingNoteId = null;

let allNotes = [];


// =====================================================
// 5. REGISTER
// =====================================================

registerBtn.addEventListener("click", async () => {

    const email = emailInput.value.trim();

    const password = passwordInput.value.trim();


    if (!email || !password) {

        authMessage.textContent =
            "Please enter email and password.";

        return;
    }


    if (password.length < 6) {

        authMessage.textContent =
            "Password must be at least 6 characters.";

        return;
    }


    try {

        await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        authMessage.textContent =
            "Account created successfully!";

    } catch (error) {

        authMessage.textContent =
            getFriendlyError(error);

    }

});


// =====================================================
// 6. LOGIN
// =====================================================

loginBtn.addEventListener("click", async () => {

    const email = emailInput.value.trim();

    const password = passwordInput.value.trim();


    if (!email || !password) {

        authMessage.textContent =
            "Please enter email and password.";

        return;
    }


    try {

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        authMessage.textContent = "";

    } catch (error) {

        authMessage.textContent =
            getFriendlyError(error);

    }

});


// =====================================================
// 7. LOGOUT
// =====================================================

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

    } catch (error) {

        console.error(error);

    }

});


// =====================================================
// 8. AUTH STATE
// =====================================================

onAuthStateChanged(auth, async (user) => {

    if (user) {

        currentUser = user;

        loginSection.style.display = "none";

        notesSection.style.display = "block";

        logoutBtn.style.display = "block";

        await loadNotes();

    } else {

        currentUser = null;

        loginSection.style.display = "block";

        notesSection.style.display = "none";

        logoutBtn.style.display = "none";

        allNotes = [];

    }

});


// =====================================================
// 9. OPEN NEW NOTE MODAL
// =====================================================

newNoteBtn.addEventListener("click", () => {

    editingNoteId = null;

    modalTitle.textContent = "Create New Note";

    noteTitle.value = "";

    noteContent.value = "";

    saveNoteBtn.textContent = "Save Note";

    noteModal.style.display = "flex";

});


// =====================================================
// 10. CLOSE MODAL
// =====================================================

cancelBtn.addEventListener("click", () => {

    closeModal();

});


// =====================================================
// 11. SAVE NOTE
// =====================================================

saveNoteBtn.addEventListener("click", async () => {

    const title = noteTitle.value.trim();

    const content = noteContent.value.trim();


    if (!title || !content) {

        alert("Please enter both title and content.");

        return;
    }


    if (!currentUser) {

        alert("Please login first.");

        return;
    }


    try {

        if (editingNoteId) {

            const noteReference =
                doc(db, "notes", editingNoteId);

            await updateDoc(noteReference, {

                title: title,

                content: content,

                updatedAt: serverTimestamp()

            });

        } else {

            await addDoc(collection(db, "notes"), {

                title: title,

                content: content,

                userId: currentUser.uid,

                createdAt: serverTimestamp(),

                updatedAt: serverTimestamp()

            });

        }


        closeModal();

        await loadNotes();

    } catch (error) {

        console.error(error);

        alert("Unable to save note.");

    }

});


// =====================================================
// 12. LOAD NOTES
// =====================================================

async function loadNotes() {

    if (!currentUser) return;


    try {

        const notesQuery = query(

            collection(db, "notes"),

            where(
                "userId",
                "==",
                currentUser.uid
            )

        );


        const snapshot =
            await getDocs(notesQuery);


        allNotes = snapshot.docs.map(note => ({

            id: note.id,

            ...note.data()

        }));


        allNotes.sort((a, b) => {

            const dateA =
                a.createdAt?.toMillis?.() || 0;

            const dateB =
                b.createdAt?.toMillis?.() || 0;

            return dateB - dateA;

        });


        displayNotes(allNotes);

    } catch (error) {

        console.error(error);

        notesContainer.innerHTML = `
            <div class="empty-state">
                <div class="emoji">⚠️</div>
                <h3>Unable to load notes</h3>
                <p>Please check your Firebase configuration.</p>
            </div>
        `;

    }

}


// =====================================================
// 13. DISPLAY NOTES
// =====================================================

function displayNotes(notes) {

    notesContainer.innerHTML = "";


    if (notes.length === 0) {

        notesContainer.innerHTML = `
            <div class="empty-state">

                <div class="emoji">
                    📝
                </div>

                <h3>No notes yet</h3>

                <p>
                    Create your first cloud note!
                </p>

            </div>
        `;

        return;
    }


    notes.forEach(note => {

        const card =
            document.createElement("div");

        card.className = "note-card";


        const title =
            escapeHTML(note.title);

        const content =
            escapeHTML(note.content);


        const date =
            formatDate(note.createdAt);


        card.innerHTML = `

            <h3>
                ${title}
            </h3>

            <p>
                ${content}
            </p>

            <div class="note-date">
                ${date}
            </div>

            <div class="note-actions">

                <button
                    class="edit-btn"
                    data-id="${note.id}"
                >
                    Edit
                </button>

                <button
                    class="delete-btn"
                    data-id="${note.id}"
                >
                    Delete
                </button>

            </div>
        `;


        notesContainer.appendChild(card);

    });


    document
        .querySelectorAll(".edit-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => editNote(button.dataset.id)
            );

        });


    document
        .querySelectorAll(".delete-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => deleteNote(button.dataset.id)
            );

        });

}


// =====================================================
// 14. EDIT NOTE
// =====================================================

function editNote(noteId) {

    const note =
        allNotes.find(note => note.id === noteId);


    if (!note) return;


    editingNoteId = noteId;

    modalTitle.textContent = "Edit Note";

    noteTitle.value = note.title;

    noteContent.value = note.content;

    saveNoteBtn.textContent = "Update Note";

    noteModal.style.display = "flex";

}


// =====================================================
// 15. DELETE NOTE
// =====================================================

async function deleteNote(noteId) {

    const confirmed =
        confirm("Are you sure you want to delete this note?");


    if (!confirmed) return;


    try {

        await deleteDoc(
            doc(db, "notes", noteId)
        );

        await loadNotes();

    } catch (error) {

        console.error(error);

        alert("Unable to delete note.");

    }

}


// =====================================================
// 16. SEARCH
// =====================================================

searchInput.addEventListener("input", () => {

    const search =
        searchInput.value
            .toLowerCase()
            .trim();


    const filtered =
        allNotes.filter(note =>

            note.title
                .toLowerCase()
                .includes(search)

            ||

            note.content
                .toLowerCase()
                .includes(search)

        );


    displayNotes(filtered);

});


// =====================================================
// 17. CLOSE MODAL
// =====================================================

function closeModal() {

    noteModal.style.display = "none";

    editingNoteId = null;

    noteTitle.value = "";

    noteContent.value = "";

}


// =====================================================
// 18. FORMAT DATE
// =====================================================

function formatDate(timestamp) {

    if (!timestamp) {

        return "Just now";

    }


    const date =
        timestamp.toDate();


    return date.toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );

}


// =====================================================
// 19. ESCAPE HTML
// =====================================================

function escapeHTML(value) {

    return String(value)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


// =====================================================
// 20. FRIENDLY FIREBASE ERRORS
// =====================================================

function getFriendlyError(error) {

    switch (error.code) {

        case "auth/email-already-in-use":
            return "This email is already registered.";

        case "auth/invalid-email":
            return "Please enter a valid email.";

        case "auth/weak-password":
            return "Password is too weak.";

        case "auth/invalid-credential":
            return "Incorrect email or password.";

        case "auth/user-not-found":
            return "No account found with this email.";

        case "auth/wrong-password":
            return "Incorrect password.";

        default:
            return "Something went wrong. Please try again.";

    }

}