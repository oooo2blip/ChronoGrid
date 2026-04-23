// ChronoGrid - 详情框模块

const TaskDetail = {
    open(taskId) {
        const task = DataModel.findTaskById(State.tasks, taskId);
        if (!task) return;
        
        State.currentDetailTaskId = taskId;
        document.getElementById('detail-task-title').textContent = task.title;
        
        const container = document.getElementById('task-detail-content');
        
        const priorityTexts = { low: '低', medium: '中', high: '高' };
        const statusTexts = { 
            'todo': '待办', 
            'in-progress': '进行中', 
            'done': '已完成' 
        };
        
        let dependenciesHtml = '';
        if (task.dependencies && task.dependencies.length > 0) {
            const deps = task.dependencies.map(depId => {
                const depTask = DataModel.findTaskById(State.tasks, depId);
                if (!depTask) return '';
                const isDone = depTask.status === 'done';
                return `<div class="dependency-item ${!isDone ? 'blocked' : ''}">
                    <span class="dependency-status ${isDone ? 'done' : 'pending'}"></span>
                    ${Utils.escapeHtml(depTask.title)} (${isDone ? '已完成' : '未完成'})
                </div>`;
            }).join('');
            
            dependenciesHtml = `
                <div class="detail-section">
                    <div class="detail-label">前置任务</div>
                    ${deps}
                </div>
            `;
        }
        
        let tagsHtml = '';
        if (task.tags && task.tags.length > 0) {
            const tags = task.tags.map(tag => `<span class="tag">${Utils.escapeHtml(tag)}</span>`).join('');
            tagsHtml = `
                <div class="detail-section">
                    <div class="detail-label">标签</div>
                    <div class="detail-tags">${tags}</div>
                </div>
            `;
        }
        
        const overdue = Utils.isOverdue(task.dueDate);
        
        container.innerHTML = `
            <div class="detail-section">
                <div class="detail-label">描述</div>
                <div class="detail-value">${task.description ? Utils.escapeHtml(task.description) : '暂无描述'}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">优先级</div>
                <div class="detail-value priority-${task.priority}">${priorityTexts[task.priority]}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">状态</div>
                <div class="detail-value status-${task.status}">${statusTexts[task.status]}</div>
            </div>
            
            ${task.startDate ? `
            <div class="detail-section">
                <div class="detail-label">开始日期</div>
                <div class="detail-value">${Utils.formatFullDate(task.startDate)}</div>
            </div>
            ` : ''}
            
            ${task.dueDate ? `
            <div class="detail-section">
                <div class="detail-label">截止日期</div>
                <div class="detail-value ${overdue ? 'status-in-progress' : ''}">
                    ${Utils.formatFullDate(task.dueDate)}
                    ${overdue ? ' (已过期)' : ''}
                </div>
            </div>
            ` : ''}
            
            ${tagsHtml}
            ${dependenciesHtml}
        `;
        
        document.getElementById('task-detail-modal').classList.add('active');
    },
    
    close() {
        document.getElementById('task-detail-modal').classList.remove('active');
        State.currentDetailTaskId = null;
    },
    
    editCurrent() {
        if (State.currentDetailTaskId) {
            this.close();
            TaskForm.openEdit(State.currentDetailTaskId);
        }
    },
    
    deleteCurrent() {
        if (State.currentDetailTaskId) {
            if (confirm('确定要删除这个任务吗？')) {
                State.tasks = DataModel.deleteTaskById(State.tasks, State.currentDetailTaskId);
                ReminderEngine.clearTaskReminders(State.currentDetailTaskId);
                this.close();
                this.renderAllViews();
                DataModel.saveTasks(State.tasks);
                NotificationSystem.showNotification('成功', '任务已删除');
            }
        }
    },
    
    renderAllViews() {
        KanbanView.render();
        TimelineView.render();
    }
};

window.TaskDetail = TaskDetail;
