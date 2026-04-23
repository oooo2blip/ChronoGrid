// ChronoGrid - 时间线视图渲染和控制模块

const TimelineView = {
    render() {
        this.renderTimelineDates();
        this.renderTimelineTasks();
        this.renderTimelineRows();
        this.updateTodayLine();
    },
    
    getDayWidth() {
        const baseWidth = 120;
        return Math.round(baseWidth * (State.zoomLevel / 100));
    },
    
    renderTimelineDates() {
        const container = document.getElementById('timeline-dates');
        container.innerHTML = '';
        
        const startDate = new Date(State.currentDate);
        startDate.setDate(startDate.getDate() - 14);
        
        const today = Utils.getToday();
        const dayWidth = this.getDayWidth();
        const dayNames = Utils.getDayNames();
        
        for (let i = 0; i < 29; i++) {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            
            const isTodayDate = date.toDateString() === today.toDateString();
            const isWeekend = date.getDay() === 0 || date.getDay() === 6;
            
            const dateElement = document.createElement('div');
            dateElement.className = `timeline-date ${isTodayDate ? 'today' : ''} ${isWeekend ? 'weekend' : ''}`;
            dateElement.style.minWidth = `${dayWidth}px`;
            
            dateElement.innerHTML = `
                <div class="timeline-date-label">周${dayNames[date.getDay()]}</div>
                <div class="timeline-date-value">${date.getDate()}</div>
            `;
            
            container.appendChild(dateElement);
        }
    },
    
    renderTimelineTasks() {
        const container = document.getElementById('timeline-task-list');
        container.innerHTML = '';
        
        const tasks = [...State.tasks].sort((a, b) => {
            if (!a.startDate) return 1;
            if (!b.startDate) return -1;
            return new Date(a.startDate) - new Date(b.startDate);
        });
        
        tasks.forEach(task => {
            const taskItem = document.createElement('div');
            taskItem.className = `timeline-task-item ${Utils.isOverdue(task.dueDate) ? 'overdue' : ''}`;
            taskItem.dataset.taskId = task.id;
            
            const statusColors = {
                'todo': 'var(--blue-500)',
                'in-progress': 'var(--orange-500)',
                'done': 'var(--green-500)'
            };
            
            const statusTexts = {
                'todo': '待办',
                'in-progress': '进行中',
                'done': '已完成'
            };
            
            taskItem.innerHTML = `
                <div class="timeline-task-title">${Utils.escapeHtml(task.title)}</div>
                <div class="timeline-task-meta">
                    <span style="color: ${statusColors[task.status]}">${statusTexts[task.status]}</span>
                    ${task.startDate ? `<span>开始: ${Utils.formatDisplayDate(task.startDate)}</span>` : ''}
                    ${task.dueDate ? `<span>截止: ${Utils.formatDisplayDate(task.dueDate)}</span>` : ''}
                </div>
            `;
            
            taskItem.addEventListener('click', () => TaskDetail.open(task.id));
            container.appendChild(taskItem);
        });
    },
    
    renderTimelineRows() {
        const container = document.getElementById('timeline-rows');
        container.innerHTML = '';
        
        const today = Utils.getToday();
        const startDate = new Date(State.currentDate);
        startDate.setDate(startDate.getDate() - 14);
        
        const dayWidth = this.getDayWidth();
        
        State.tasks.forEach(task => {
            const row = document.createElement('div');
            row.className = 'timeline-row';
            row.dataset.taskId = task.id;
            
            for (let i = 0; i < 29; i++) {
                const date = new Date(startDate);
                date.setDate(date.getDate() + i);
                
                const isTodayDate = date.toDateString() === today.toDateString();
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                
                const cell = document.createElement('div');
                cell.className = `timeline-cell ${isTodayDate ? 'today' : ''} ${isWeekend ? 'weekend' : ''}`;
                cell.style.minWidth = `${dayWidth}px`;
                
                row.appendChild(cell);
            }
            
            const taskBar = this.createTimelineTaskBar(task, startDate, dayWidth);
            if (taskBar) {
                row.appendChild(taskBar);
            }
            
            container.appendChild(row);
        });
    },
    
    createTimelineTaskBar(task, startDate, dayWidth) {
        if (!task.startDate || !task.dueDate) {
            return null;
        }
        
        const taskStart = new Date(task.startDate);
        const taskEnd = new Date(task.dueDate);
        
        const daysDiffStart = Math.floor((taskStart - startDate) / (1000 * 60 * 60 * 24));
        const daysDiffEnd = Math.floor((taskEnd - startDate) / (1000 * 60 * 60 * 24));
        
        if (daysDiffEnd < 0 || daysDiffStart > 28) {
            return null;
        }
        
        const displayStart = Math.max(daysDiffStart, 0);
        const displayEnd = Math.min(daysDiffEnd, 28);
        
        const left = displayStart * dayWidth;
        const width = (displayEnd - displayStart + 1) * dayWidth - 20;
        
        const minWidth = 60;
        const finalWidth = Math.max(width, minWidth);
        
        const taskBar = document.createElement('div');
        taskBar.className = `timeline-task-bar ${Utils.isOverdue(task.dueDate) ? 'overdue' : ''}`;
        taskBar.dataset.taskId = task.id;
        taskBar.dataset.status = task.status;
        taskBar.style.left = `${left + 10}px`;
        taskBar.style.width = `${finalWidth}px`;
        
        if (finalWidth > 100) {
            taskBar.innerHTML = `<span>${Utils.escapeHtml(task.title)}</span>`;
        }
        
        taskBar.addEventListener('click', () => TaskDetail.open(task.id));
        
        return taskBar;
    },
    
    updateTodayLine() {
        const todayLine = document.getElementById('today-line');
        const startDate = new Date(State.currentDate);
        startDate.setDate(startDate.getDate() - 14);
        
        const today = Utils.getToday();
        
        const daysDiff = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
        const dayWidth = this.getDayWidth();
        
        if (daysDiff >= 0 && daysDiff <= 28) {
            const left = daysDiff * dayWidth + dayWidth / 2;
            todayLine.style.left = `${left}px`;
            todayLine.style.display = 'block';
        } else {
            todayLine.style.display = 'none';
        }
    },
    
    zoomIn() {
        if (State.zoomLevel < 200) {
            State.zoomLevel += 25;
            this.updateZoomDisplay();
            this.render();
        }
    },
    
    zoomOut() {
        if (State.zoomLevel > 50) {
            State.zoomLevel -= 25;
            this.updateZoomDisplay();
            this.render();
        }
    },
    
    updateZoomDisplay() {
        document.getElementById('zoom-level').textContent = `${State.zoomLevel}%`;
    },
    
    goToToday() {
        State.currentDate = new Date();
        this.render();
    },
    
    goToPrevWeek() {
        State.currentDate.setDate(State.currentDate.getDate() - 7);
        this.render();
    },
    
    goToNextWeek() {
        State.currentDate.setDate(State.currentDate.getDate() + 7);
        this.render();
    }
};

window.TimelineView = TimelineView;
