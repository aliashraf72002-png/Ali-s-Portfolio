document.addEventListener('DOMContentLoaded', () => {
    
    // --- DYNAMIC PROJECTS LOADING ---
    const API_URL = '/api/projects';
    const projectsGrid = document.getElementById('public-projects-grid');
    const loadMoreBtn = document.getElementById('load-more-btn');
    
    let allProjects = [];
    let currentDisplayCount = 0;
    const PROJECTS_PER_PAGE = 6;

    // Fetch projects from backend
    async function loadProjects() {
        if (!projectsGrid) return;
        
        try {
            const response = await fetch(API_URL, { cache: 'no-store' });
            allProjects = await response.json();
            
            projectsGrid.innerHTML = '';
            currentDisplayCount = 0;
            
            if (allProjects.length === 0) {
                projectsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">More projects coming soon.</p>';
                loadMoreBtn.style.display = 'none';
                return;
            }

            renderNextProjects();

        } catch (error) {
            console.error('Error fetching projects:', error);
            projectsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: red;">Failed to load projects. Ensure backend server is running.</p>';
            if(loadMoreBtn) loadMoreBtn.style.display = 'none';
        }
    }

    function renderNextProjects() {
        const nextBatch = allProjects.slice(currentDisplayCount, currentDisplayCount + PROJECTS_PER_PAGE);
        
        nextBatch.forEach(project => {
            const item = document.createElement('div');
            item.className = 'work-item';
            
            // If image/video exists, show it as background or element. 
            // For simplicity, we'll keep the exact layout user wanted (square with label)
            // but add background image if available
            
            if (project.mediaPath) {
                // Fallback color in case image fails to load
                item.style.backgroundColor = project.color || '#3f5855';
                // Use quotes around the URL to handle spaces in filenames
                item.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url("${project.mediaPath}")`;
                item.style.backgroundSize = 'cover';
                item.style.backgroundPosition = 'center';
                item.style.color = 'white';
            } else {
                item.style.backgroundColor = project.color || '#3f5855';
                
                // Adjust text color based on background (rough estimate)
                if (project.color === '#eaddcd') {
                    item.style.color = '#637453';
                } else {
                    item.style.color = 'white';
                }
            }

            item.innerHTML = `
                <span style="font-size: 1.5rem; font-weight: 800; text-align: center; display: block; text-shadow: 0 2px 4px rgba(0,0,0,0.6);">${project.title}</span>
            `;
            
            // Add click event
            item.style.cursor = 'pointer';
            item.addEventListener('click', () => {
                window.location.href = `project-details.html?id=${project.id}`;
            });
            
            // Add subtle fade-in animation
            item.style.opacity = '0';
            item.style.transform = 'scale(0.95)';
            projectsGrid.appendChild(item);
            
            setTimeout(() => {
                item.style.transition = 'all 0.4s ease';
                item.style.opacity = '1';
                item.style.transform = 'scale(1)';
            }, 50);
        });

        currentDisplayCount += nextBatch.length;

        // Hide load more button if all loaded
        if (currentDisplayCount >= allProjects.length && loadMoreBtn) {
            loadMoreBtn.style.display = 'none';
        } else if (loadMoreBtn) {
            loadMoreBtn.style.display = 'inline-block';
        }
    }

    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', renderNextProjects);
    }
    
    // Init fetch
    loadProjects();

    // --- SMOOTH SCROLLING FOR NAVIGATION ---
    const navLinks = document.querySelectorAll('a[href^="#"]');

    navLinks.forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                const offset = 40; 
                window.scrollTo({
                    top: targetElement.offsetTop - offset,
                    behavior: 'smooth'
                });
            }
        });
    });

    // --- SCROLL REVEAL OBSERVER ---
    const revealCallback = (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-active');
                observer.unobserve(entry.target);
            }
        });
    };

    const revealObserver = new IntersectionObserver(revealCallback, {
        threshold: 0.15
    });

    document.querySelectorAll('.revealed').forEach(el => {
        revealObserver.observe(el);
    });
});
