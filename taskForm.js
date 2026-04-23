// ChronoGrid - 新建/编辑表单框模块

const TaskForm = {
    openNew() {
        State.editingTaskId = null;
        document.getElementById('modal-title').textContent = '新建任务';
        document.getElementById('task-form').reset();
        
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        document.getElementById('task-start-date').value = Utils.formatDate(today);
        document.getElementById('task-due-date').value = Utils.formatDate(tomorrow);
        document.getElementById('task-id').value = '';
        
        this.renderDependenciesSelector();
        this.openModal();
    },
    
    openEdit(taskId) {
        const task = DataModel.findTaskById(State.tasks, taskId);
        if (!task) return;
        
        State.editingTaskId = taskId;
        document.getElementById('modal-title').textContent = '编辑任务';
        
        document.getElementById('task-id').value = task.id;
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-description').value = task.description || '';
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-status').value = task.status;
        document.getElementById('task-start-date').value = task.startDate || '';
        document.getElementById('task-due-date').value = task.dueDate || '';
        document.getElementById('task-tags').value = task.tags ? task.tags.join(', ') : '';
        
        this.renderDependenciesSelector(taskId);
        this.openModal();
    },
    
    renderDependenciesSelector(excludeTaskId = null) {
        const container = document.getElementById('task-dependencies');
        container.innerHTML = '';
        
        const availableTasks = State.tasks.filter(t => t.id !== excludeTaskId);
        
        if (availableTasks.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无可用的前置任务</div></div>';
            return;
        }
        
        let currentDependencies = [];
        if (State.editingTaskId) {
            const currentTask = DataModel.findTaskById(State.tasks, State.editingTaskId);
            if (currentTask && currentTask.dependencies) {
                currentDependencies = currentTask.dependencies;
            }
        }
        
        availableTasks.forEach(task => {
            const isSelected = currentDependencies.includes(task.id);
            const isDone = task.status === 'done';
            
            const option = document.createElement('div');
            option.className = `dependency-option ${isSelected ? 'selected' : ''}`;
            option.dataset.taskId = task.id;
            
            option.innerHTML = `
                <input type="checkbox" class="dependency-checkbox" value="${task.id}" ${isSelected ? 'checked' : ''}>
                <span class="dependency-label">${Utils.escapeHtml(task.title)}</span>
                <span class="dependency-status-badge ${isDone ? 'done' : 'pending'}">
                    ${isDone ? '已完成' : '未完成'}
                </span>
            `;
            
            option.addEventListener('click', function(e) {
                if (e.target.type !== 'checkbox') {
                    const checkbox = this.querySelector('.dependency-checkbox');
                    checkbox.checked = !checkbox.checked;
                }
                this.classList.toggle('selected');
            });
            
            container.appendChild(option);
        });
    },
    
    handleSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const taskData = {
            title: formData.get('title').trim(),
            description: formData.get('description').trim(),
            priority: formData.get('priority'),
            status: formData.get('status'),
            startDate: formData.get('startDate'),
            dueDate: formData.get('dueDate'),
            tags: formData.get('tags').split(',').map(t => t.trim()).filter(t => t),
            dependencies: this.getSelectedDependencies()
        };
        
        if (!taskData.title) {
            NotificationSystem.showNotification('错误', '请输入任务标题');
            return;
        }
        
        let taskMarkedComplete = false;
        let taskTitle = taskData.title;
        
        if (State.editingTaskId) {
            const taskIndex = State.tasks.findIndex(t => t.id === State.editingTaskId);
            if (taskIndex !== -1) {
                const oldTask = State.tasks[taskIndex];
                const wasNotDone = oldTask.status !== 'done';
                const isNowDone = taskData.status === 'done';
                
                if (wasNotDone && isNowDone) {
                    taskMarkedComplete = true;
                    ReminderEngine.clearTaskReminders(State.editingTaskId);
                }
                
                const dateOrPriorityChanged = 
                    oldTask.dueDate !== taskData.dueDate || 
                    oldTask.priority !== taskData.priority;
                
                if (dateOrPriorityChanged && !isNowDone) {
                    ReminderEngine.clearTaskReminders(State.editingTaskId);
                }
                
                State.tasks[taskIndex] = DataModel.updateTask(oldTask, taskData);
            }
        } else {
            const newTask = DataModel.createNewTask(taskData);
            State.tasks.push(newTask);
        }
        
        this.closeModal();
        this.renderAllViews();
        DataModel.saveTasks(State.tasks);
        
        if (taskMarkedComplete) {
            NotificationSystem.showNotification('任务完成', `"${taskTitle}" 已标记为完成`);
        } else {
            NotificationSystem.showNotification('成功', State.editingTaskId ? '任务已更新' : '任务已创建');
        }
    },
    
    getSelectedDependencies() {
        const checkboxes = document.querySelectorAll('.dependency-checkbox:checked');
        return Array.from(checkboxes).map(cb => cb.value);
    },
    
    openModal() {
        document.getElementById('task-modal').classList.add('active');
    },
    
    closeModal() {
        document.getElementById('task-modal').classList.remove('active');
        State.editingTaskId = null;
    },
    
    renderAllViews() {
        KanbanView.render();
        TimelineView.render();
    }
};

window.TaskForm = TaskForm;
