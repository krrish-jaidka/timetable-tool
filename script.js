document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const generateBtn = document.getElementById('generateBtn');
    const clearBtn = document.getElementById('clearBtn');
    const timetableWrapper = document.getElementById('timetableWrapper');
    
    const taskNameInput = document.getElementById('taskName');
    const taskColorInput = document.getElementById('taskColor');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');

    // --- State ---
    let tasks = [];
    let draggedTask = null;

    // --- Timetable Generation ---
    const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

    function parseTime(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    }

    function formatTime(minutes) {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`;
    }

    function generateGrid() {
        const numDays = parseInt(document.getElementById('days').value);
        const startMins = parseTime(document.getElementById('startTime').value);
        let endMins = parseTime(document.getElementById('endTime').value);
        const slotDuration = parseInt(document.getElementById('slotDuration').value);

        if (endMins <= startMins) {
            endMins += 24 * 60; // handle overnight if needed, though simple UI assumes same day
        }

        // Calculate slots
        const slots = [];
        for (let t = startMins; t < endMins; t += slotDuration) {
            slots.push({
                start: t,
                end: Math.min(t + slotDuration, endMins)
            });
        }

        if (slots.length === 0) {
            alert('Invalid time range');
            return;
        }

        // Build HTML
        let html = `<div class="timetable-grid" style="grid-template-columns: 80px repeat(${numDays}, 1fr);">`;
        
        // Header Row
        html += `<div class="grid-header time-label">Time</div>`;
        for (let i = 0; i < numDays; i++) {
            html += `<div class="grid-header">${daysOfWeek[i]}</div>`;
        }

        // Time Rows
        slots.forEach((slot, rowIdx) => {
            html += `<div class="grid-cell time-label" style="grid-row: ${rowIdx + 2}; grid-column: 1;">
                <span style="font-size: 0.75rem;">${formatTime(slot.start)}<br>${formatTime(slot.end)}</span>
            </div>`;

            for (let dayIdx = 0; dayIdx < numDays; dayIdx++) {
                html += `<div class="grid-cell drop-zone" 
                            data-day="${dayIdx}" 
                            data-slot="${rowIdx}" 
                            style="grid-row: ${rowIdx + 2}; grid-column: ${dayIdx + 2};">
                        </div>`;
            }
        });

        html += `</div>`;
        timetableWrapper.innerHTML = html;

        setupDragAndDrop();
    }

    generateBtn.addEventListener('click', generateGrid);

    clearBtn.addEventListener('click', () => {
        if(confirm('Are you sure you want to clear the timetable?')) {
            const placedTasks = document.querySelectorAll('.placed-task');
            placedTasks.forEach(pt => pt.remove());
        }
    });

    // --- Task Management ---
    // Pre-populate some tasks
    const defaultTasks = [
        { id: 't1', name: 'Mathematics', color: '#ef4444' },
        { id: 't2', name: 'Physics', color: '#3b82f6' },
        { id: 't3', name: 'Chemistry', color: '#10b981' },
        { id: 't4', name: 'Break', color: '#f59e0b' }
    ];
    
    function renderTasks() {
        taskList.innerHTML = '';
        tasks.forEach(task => {
            const el = document.createElement('div');
            el.className = 'task-item';
            el.style.setProperty('--task-color', task.color);
            el.draggable = true;
            el.dataset.id = task.id;
            
            el.innerHTML = `
                <span>${task.name}</span>
                <i class="fa-solid fa-xmark remove-task"></i>
            `;
            
            el.addEventListener('dragstart', handleDragStart);
            el.addEventListener('dragend', handleDragEnd);
            
            el.querySelector('.remove-task').addEventListener('click', () => {
                tasks = tasks.filter(t => t.id !== task.id);
                renderTasks();
            });

            taskList.appendChild(el);
        });
    }

    function addTask() {
        const name = taskNameInput.value.trim();
        const color = taskColorInput.value;
        if (!name) return;

        tasks.push({
            id: 'task_' + Date.now(),
            name,
            color
        });

        taskNameInput.value = '';
        renderTasks();
    }

    addTaskBtn.addEventListener('click', addTask);
    taskNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    // Initialize default tasks
    tasks = [...defaultTasks];
    renderTasks();


    // --- Drag and Drop Logic ---
    function handleDragStart(e) {
        draggedTask = tasks.find(t => t.id === e.target.dataset.id);
        e.dataTransfer.effectAllowed = 'copy';
        setTimeout(() => e.target.style.opacity = '0.5', 0);
    }

    function handleDragEnd(e) {
        e.target.style.opacity = '1';
        draggedTask = null;
        document.querySelectorAll('.drop-zone').forEach(zone => {
            zone.classList.remove('drag-over');
        });
    }

    function setupDragAndDrop() {
        const dropZones = document.querySelectorAll('.drop-zone');
        
        dropZones.forEach(zone => {
            zone.addEventListener('dragenter', (e) => {
                e.preventDefault();
                zone.classList.add('drag-over');
            });

            zone.addEventListener('dragover', (e) => {
                e.preventDefault(); // Necessary to allow dropping
            });

            zone.addEventListener('dragleave', (e) => {
                zone.classList.remove('drag-over');
            });

            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('drag-over');
                
                if (draggedTask) {
                    placeTaskInZone(zone, draggedTask);
                }
            });
        });
    }

    function placeTaskInZone(zone, task) {
        // Clear existing task in this slot if any
        zone.innerHTML = '';
        
        const taskEl = document.createElement('div');
        taskEl.className = 'placed-task';
        taskEl.style.backgroundColor = task.color;
        taskEl.style.color = '#fff';
        
        taskEl.innerHTML = `
            ${task.name}
            <i class="fa-solid fa-xmark remove-assignment"></i>
        `;

        taskEl.querySelector('.remove-assignment').addEventListener('click', (e) => {
            e.stopPropagation();
            taskEl.remove();
        });

        zone.appendChild(taskEl);
    }
});
