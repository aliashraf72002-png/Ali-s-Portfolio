const API_URL = '/api/projects';
const form = document.getElementById('addProjectForm');
const projectsGrid = document.getElementById('projectsGrid');
const submitBtn = document.getElementById('submitBtn');
const formTitle = document.getElementById('formTitle');
const cancelEditBtn = document.getElementById('cancelEditBtn');

let editingId = null;    // null = adding new, string = editing existing
let dragSrcEl = null;    // element being dragged

// ─── Load & Render ────────────────────────────────────────────────────────────
async function loadProjects() {
    try {
        const response = await fetch(API_URL);
        const projects = await response.json();

        projectsGrid.innerHTML = '';

        if (projects.length === 0) {
            projectsGrid.innerHTML = '<p>No projects found. Add one above.</p>';
            return;
        }

        projects.forEach(project => renderCard(project));
    } catch (error) {
        console.error('Error loading projects:', error);
        projectsGrid.innerHTML = '<p style="color:red;">Error loading projects. Is the server running?</p>';
    }
}

function renderCard(project) {
    const card = document.createElement('div');
    card.className = 'project-card';
    card.setAttribute('draggable', 'true');
    card.dataset.id = project.id;

    // Media HTML
    let mediaHTML = '';
    if (project.mediaPath) {
        const ext = project.mediaPath.split('.').pop().toLowerCase();
        if (['mp4', 'webm', 'ogg'].includes(ext)) {
            mediaHTML = `<video class="project-img" src="${project.mediaPath}" autoplay loop muted playsinline style="object-fit:cover;"></video>`;
        } else {
            mediaHTML = `<img src="${project.mediaPath}" class="project-img" alt="${project.title}">`;
        }
    } else {
        mediaHTML = `<div class="project-img" style="background:${project.color || '#3f5855'}; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700;">No Image</div>`;
    }

    card.innerHTML = `
        <div class="drag-handle" title="Drag to reorder">⠿</div>
        ${mediaHTML}
        <div class="project-title">${project.title}</div>
        <div class="project-desc">${project.description}</div>
        <div style="display:flex; gap:8px; margin-top:10px;">
            <button class="btn-edit" onclick="startEdit('${project.id}')">
                <i class="fa-solid fa-pen"></i> Edit
            </button>
            <button class="btn-delete" onclick="deleteProject('${project.id}')">
                <i class="fa-solid fa-trash"></i> Delete
            </button>
        </div>
    `;

    // Drag events
    card.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragover', handleDragOver);
    card.addEventListener('dragenter', handleDragEnter);
    card.addEventListener('dragleave', handleDragLeave);
    card.addEventListener('drop', handleDrop);
    card.addEventListener('dragend', handleDragEnd);

    projectsGrid.appendChild(card);
}

// ─── Edit ─────────────────────────────────────────────────────────────────────
async function startEdit(id) {
    try {
        const res = await fetch(API_URL);
        const projects = await res.json();
        const project = projects.find(p => p.id === id);
        if (!project) return alert('Project not found');

        editingId = id;

        // Fill form
        document.getElementById('title').value = project.title || '';
        document.getElementById('label').value = project.label || '';
        document.getElementById('description').value = project.description || '';
        document.getElementById('color').value = project.color || '#3f5855';

        formTitle.textContent = 'Edit Project';
        submitBtn.textContent = 'Save Changes';
        cancelEditBtn.style.display = 'inline-block';

        // Scroll to form
        form.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
        console.error('Error loading project for edit:', err);
    }
}

function cancelEdit() {
    editingId = null;
    form.reset();
    formTitle.textContent = 'Add New Project';
    submitBtn.textContent = 'Add Project';
    cancelEditBtn.style.display = 'none';
}

// ─── Form Submit (Add or Edit) ─────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.textContent = editingId ? 'Saving...' : 'Uploading...';
    submitBtn.disabled = true;

    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('label', document.getElementById('label').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('color', document.getElementById('color').value);

    const mediaFile = document.getElementById('media').files[0];
    if (mediaFile) formData.append('media', mediaFile);

    try {
        const url = editingId ? `${API_URL}/${editingId}` : API_URL;
        const method = editingId ? 'PUT' : 'POST';

        const response = await fetch(url, { method, body: formData });

        if (response.ok) {
            showToast(editingId ? 'Project Updated!' : 'Project Added!');
            cancelEdit();
            loadProjects();
        } else {
            alert('Error saving project.');
        }
    } catch (error) {
        console.error('Submission error:', error);
        alert('Server error. Is the server running?');
    } finally {
        submitBtn.textContent = editingId ? 'Save Changes' : 'Add Project';
        submitBtn.disabled = false;
    }
});

// ─── Delete ───────────────────────────────────────────────────────────────────
async function deleteProject(id) {
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Project Deleted', '#ff4757');
            loadProjects();
        } else {
            alert('Failed to delete.');
        }
    } catch (error) {
        console.error('Delete error:', error);
    }
}

// ─── Drag & Drop Reorder ──────────────────────────────────────────────────────
function handleDragStart(e) {
    dragSrcEl = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.id);
    this.classList.add('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    this.classList.add('drag-over');
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    e.stopPropagation();
    e.preventDefault();

    if (dragSrcEl !== this) {
        const cards = [...projectsGrid.querySelectorAll('.project-card')];
        const srcIdx = cards.indexOf(dragSrcEl);
        const tgtIdx = cards.indexOf(this);

        if (srcIdx < tgtIdx) {
            projectsGrid.insertBefore(dragSrcEl, this.nextSibling);
        } else {
            projectsGrid.insertBefore(dragSrcEl, this);
        }

        saveNewOrder();
    }

    this.classList.remove('drag-over');
    return false;
}

function handleDragEnd(e) {
    document.querySelectorAll('.project-card').forEach(c => {
        c.classList.remove('drag-over');
        c.classList.remove('dragging');
    });
}

async function saveNewOrder() {
    const orderedIds = [...projectsGrid.querySelectorAll('.project-card')].map(c => c.dataset.id);
    try {
        await fetch(`${API_URL}/reorder`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderedIds })
        });
        showToast('Order saved! ✓', '#3d9970');
    } catch (err) {
        console.error('Reorder error:', err);
    }
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(message, color = '#2ed573') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.background = color;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
loadProjects();
