// ChronoGrid - 拖拽排序模块

const DragDrop = {
    setup() {
        document.addEventListener('dragstart', (e) => this.handleDragStart(e));
        document.addEventListener('dragend', (e) => this.handleDragEnd(e));
        
        document.querySelectorAll('.kanban-column').forEach(column => {
            column.addEventListener('dragover', (e) => this.handleDragOver(e));
            column.addEventListener('dragleave', (e) => this.handleDragLeave(e));
            column.addEventListener('drop', (e) => this.handleDrop(e));
        });
        
        document.querySelectorAll('.task-list').forEach(list => {
            list.addEventListener('dragover', (e) => this.handleListDragOver(e));
        });
    },
    
    handleDragStart(e) {
        if (e.target.classList.contains('task-card')) {
            State.draggedTask = e.target;
            e.target.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', e.target.dataset.taskId);
        }
    },
    
    handleDragEnd(e) {
        if (e.target.classList.contains('task-card')) {
            e.target.classList.remove('dragging');
            State.draggedTask = null;
            
            document.querySelectorAll('.kanban-column').forEach(col => {
                col.classList.remove('drag-over');
            });
        }
    },
    
    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        e.currentTarget.classList.add('drag-over');
    },
    
    handleDragLeave(e) {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            e.currentTarget.classList.remove('drag-over');
        }
    },
    
    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = e.currentTarget.dataset.status;
        
        this.moveTask(taskId, newStatus);
    },
    
    handleListDragOver(e) {
        e.preventDefault();
        const afterElement = this.getDragAfterElement(e.currentTarget, e.clientY);
        const dragging = document.querySelector('.dragging');
        
        if (afterElement == null) {
            e.currentTarget.appendChild(dragging);
        } else {
            e.currentTarget.insertBefore(dragging, afterElement);
        }
    },
    
    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];
        
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    },
    
    moveTask(taskId, newStatus) {
        const task = DataModel.findTaskById(State.tasks, taskId);
        if (!task) return;
        
        if (newStatus !== 'todo' && !DataModel.canStartTask(task, State.tasks)) {
            NotificationSystem.showNotification('任务无法开始', '存在未完成的前置任务');
            KanbanView.render();
            return;
        }
        
        const wasNotDone = task.status !== 'done';
        const isNowDone = newStatus === 'done';
        
        const taskIndex = State.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            State.tasks[taskIndex] = {
                ...State.tasks[taskIndex],
                status: newStatus
            };
        }
        
        if (wasNotDone && isNowDone) {
            ReminderEngine.clearTaskReminders(taskId);
            NotificationSystem.showNotification('任务完成', `"${task.title}" 已标记为完成`);
        }
        
        this.renderAllViews();
        DataModel.saveTasks(State.tasks);
    },
    
    renderAllViews() {
        KanbanView.render();
        TimelineView.render();
    }
};

window.DragDrop = DragDrop;
