const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_FILE = path.join(__dirname, 'projects.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serve static files from the root

// Setup Multer for image/video uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath);
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// Helper to read DB
function readDB() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify([]));
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

// Helper to write DB
function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Routes
// 1. Get all projects
app.get('/api/projects', (req, res) => {
    try {
        const projects = readDB();
        res.json(projects);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read projects' });
    }
});

// 2. Add a new project
app.post('/api/projects', upload.single('media'), (req, res) => {
    try {
        const projects = readDB();
        const newProject = {
            id: Date.now().toString(),
            title: req.body.title,
            description: req.body.description,
            label: req.body.label || 'PROJECT',
            color: req.body.color || '#3f5855',
            mediaPath: req.file ? `/uploads/${req.file.filename}` : null,
            createdAt: new Date().toISOString()
        };
        
        projects.unshift(newProject); // Add to the beginning
        writeDB(projects);
        
        res.status(201).json(newProject);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to add project' });
    }
});

// 3. Delete a project
app.delete('/api/projects/:id', (req, res) => {
    try {
        let projects = readDB();
        const projectId = req.params.id;
        const projectIndex = projects.findIndex(p => p.id === projectId);
        
        if (projectIndex === -1) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Optional: delete the media file
        const project = projects[projectIndex];
        if (project.mediaPath) {
            const filePath = path.join(__dirname, project.mediaPath);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        projects.splice(projectIndex, 1);
        writeDB(projects);
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete project' });
    }
});

// 4. Reorder projects (MUST be before the :id routes to avoid conflict)
app.patch('/api/projects/reorder', (req, res) => {
    try {
        const { orderedIds } = req.body;
        console.log('[REORDER] Received orderedIds:', orderedIds);
        if (!orderedIds || !Array.isArray(orderedIds)) {
            return res.status(400).json({ error: 'orderedIds array required' });
        }
        let projects = readDB();
        const reordered = orderedIds.map(id => projects.find(p => p.id === id)).filter(Boolean);
        writeDB(reordered);
        console.log('[REORDER] Saved new order successfully');
        res.json({ success: true });
    } catch (error) {
        console.error('[REORDER] Error:', error);
        res.status(500).json({ error: 'Failed to reorder projects' });
    }
});

// 5. Edit/Update a project
app.put('/api/projects/:id', upload.single('media'), (req, res) => {
    try {
        let projects = readDB();
        const projectIndex = projects.findIndex(p => p.id === req.params.id);
        
        if (projectIndex === -1) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const existing = projects[projectIndex];
        
        // Update fields
        existing.title = req.body.title || existing.title;
        existing.description = req.body.description || existing.description;
        existing.label = req.body.label || existing.label;
        existing.color = req.body.color || existing.color;
        
        // If a new media file was uploaded, replace old one
        if (req.file) {
            if (existing.mediaPath) {
                const oldPath = path.join(__dirname, existing.mediaPath);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            existing.mediaPath = `/uploads/${req.file.filename}`;
        }

        projects[projectIndex] = existing;
        writeDB(projects);
        
        res.json(existing);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update project' });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Portfolio Server is LIVE!`);
    console.log(`----------------------------------`);
    console.log(`🏠 Main Site: http://localhost:${PORT}/index.html`);
    console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard.html`);
    console.log(`📡 Port:      ${PORT}`);
    console.log(`📂 Directory: ${__dirname}`);
    console.log(`----------------------------------\n`);
});
