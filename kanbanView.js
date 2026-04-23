// ChronoGrid - 看板视图渲染模块

const KanbanView = {
    render() {
        const tasks = State.tasks;
        
        const todoTasks = Utils.filterTasksByStatus(tasks, 'todo');
        const inProgressTasks = Utils.filterTasksByStatus(tasks, 'in-progress');
        const doneTasks = Utils.filterTasksByStatus(tasks, 'done');
        
        this.renderTaskColumn('todo', todoTasks);
        this.renderTaskColumn('in-progress', inProgressTasks);
        this.renderTaskColumn('done', doneTasks);
        
        this.updateTaskCounts();
    },
    
    renderTaskColumn(status, taskList) {
        const container = document.getElementById(`${status}-list`);
        container.innerHTML = '';
        
        if (taskList.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div class="empty-state-text">暂无任务</div>
                </div>
            `;
            return;
        }
        
        taskList.forEach(task => {
            const taskCard = this.createTaskCard(task);
            container.appendChild(taskCard);
        });
    },
    
    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = `task-card ${Utils.isOverdue(task.dueDate) ? 'overdue' : ''}`;
        card.dataset.taskId = task.id;
        card.dataset.status = task.status;
        card.draggable = true;
        
        const priorityBadgeClass = `priority-badge priority-${task.priority}`;
        const priorityText = Utils.getPriorityText(task.priority);
        
        const tagsHtml = task.tags && task.tags.length > 0 
            ? task.tags.map(tag => `<span class="tag">${tag}</span>`).join('') 
            : '';
        
        const dependenciesHtml = this.renderDependencies(task);
        
        let dueDateHtml = '';
        if (task.dueDate) {
            const overdue = Utils.isOverdue(task.dueDate);
            const today = Utils.isToday(task.dueDate);
            let dueClass = 'task-due-date';
            if (overdue) dueClass += ' overdue';
            if (today) dueClass += ' today';
            
            const dueDate = new Date(task.dueDate);
            const formattedDate = dueDate.toLocaleDateString('zh-CN', { 
                month: 'short', 
                day: 'numeric' 
            });
            
            dueDateHtml = `
                <div class="${dueClass}">
                    <span class="icon">📅</span>
                    ${formattedDate}
                    ${overdue ? ' (已过期)' : ''}
                    ${today ? ' (今天)' : ''}
                </div>
            `;
        }
        
        const descriptionHtml = task.description 
            ? `<div class="task-description">${Utils.truncateText(task.description, 100)}</div>` 
            : '';
        
        card.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${Utils.escapeHtml(task.title)}</h3>
                <span class="${priorityBadgeClass}">${priorityText}</span>
            </div>
            ${descriptionHtml}
            <div class="task-meta">
                ${dueDateHtml}
            </div>
            ${tagsHtml ? `<div class="task-tags">${tagsHtml}</div>` : ''}
            ${dependenciesHtml}
        `;
        
        card.addEventListener('click', function(e) {
            if (!e.target.closest('.dependency-item')) {
                TaskDetail.open(task.id);
            }
        });
        
        return card;
    },
    
    renderDependencies(task) {
        if (!task.dependencies || task.dependencies.length === 0) {
            return '';
        }
        
        const tasks = State.tasks;
        
        const dependencies = task.dependencies.map(depId => {
            const depTask = DataModel.findTaskById(tasks, depId);
            if (!depTask) return '';
            
            const isDone = depTask.status === 'done';
            const statusClass = isDone ? 'done' : 'pending';
            const itemClass = !isDone ? 'blocked' : '';
            
            return `
                <div class="dependency-item ${itemClass}" data-dep-id="${depId}">
                    <span class="dependency-status ${statusClass}"></span>
                    ${Utils.escapeHtml(depTask.title)}
                    ${isDone ? ' ✓' : ' (未完成)'}
                </div>
            `;
        }).join('');
        
        return `
            <div class="task-dependencies">
                <div class="dependencies-label">前置任务：</div>
                ${dependencies}
            </div>
        `;
    },
    
    updateTaskCounts() {
        const tasks = State.tasks;
        
        const todoCount = tasks.filter(t => t.status === 'todo').length;
        const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
        const doneCount = tasks.filter(t => t.status === 'done').length;
        
        document.getElementById('todo-count').textContent = todoCount;
        document.getElementById('in-progress-count').textContent = inProgressCount;
        document.getElementById('done-count').textContent = doneCount;
    }
};

window.KanbanView = KanbanView;
