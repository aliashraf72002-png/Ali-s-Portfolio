document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const projectId = urlParams.get('id');
    const contentDiv = document.getElementById('project-content');

    if (!projectId) {
        contentDiv.innerHTML = '<div style="padding: 100px; text-align: center; color: red; font-size: 1.2rem;">Project ID is missing.</div>';
        return;
    }

    try {
        const response = await fetch('/api/projects');
        const projects = await response.json();
        const project = projects.find(p => p.id === projectId);

        if (!project) {
            contentDiv.innerHTML = '<div style="padding: 100px; text-align: center; color: red; font-size: 1.2rem;">Project not found. It might have been deleted.</div>';
            return;
        }

        let mediaHtml = '';
        if (project.mediaPath) {
            const ext = project.mediaPath.split('.').pop().toLowerCase();
            if (['mp4', 'webm', 'ogg'].includes(ext)) {
                mediaHtml = `<video class="pd-image" src="${project.mediaPath}" autoplay loop muted playsinline controls></video>`;
            } else {
                mediaHtml = `<img class="pd-image" src="${project.mediaPath}" alt="${project.title}">`;
            }
        } else {
            mediaHtml = `<div class="pd-image" style="background-color: ${project.color || '#3f5855'}; display: flex; align-items: center; justify-content: center; height: 350px; color: white; font-size: 2.5rem; font-weight: bold;">No Media Provided</div>`;
        }

        contentDiv.innerHTML = `
            ${mediaHtml}
            <div class="pd-content">
                <div class="pd-label">${project.label || 'PROJECT'}</div>
                <h1 class="pd-title">${project.title}</h1>
                <div class="pd-desc">${project.description || 'No description available for this project.'}</div>
            </div>
        `;
        
        document.title = `${project.title} - Ali Ashraf`;

    } catch (error) {
        console.error('Error loading project details:', error);
        contentDiv.innerHTML = '<div style="padding: 100px; text-align: center; color: red; font-size: 1.2rem;">Could not load details. Make sure the backend server (port 4000) is running.</div>';
    }
});
