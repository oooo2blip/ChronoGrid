// ChronoGrid - 任务调度器 JavaScript 核心逻辑

// 全局变量
let tasks = [];
let currentView = 'kanban';
let zoomLevel = 100;
let currentDate = new Date();
let editingTaskId = null;
let currentDetailTaskId = null;
let draggedTask = null;
let remindedTasks = {}; // 记录已提醒的任务，避免重复提醒

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    renderAllViews();
    startReminderCheck();
});

// 初始化应用
function initializeApp() {
    // 设置默认日期
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    document.getElementById('task-start-date').value = formatDate(today);
    document.getElementById('task-due-date').value = formatDate(tomorrow);
}

// 设置事件监听器
function setupEventListeners() {
    // 视图切换
    document.getElementById('kanban-view-btn').addEventListener('click', () => switchView('kanban'));
    document.getElementById('timeline-view-btn').addEventListener('click', () => switchView('timeline'));
    
    // 新建任务按钮
    document.getElementById('add-task-btn').addEventListener('click', openNewTaskModal);
    
    // 模态框关闭
    document.getElementById('close-modal-btn').addEventListener('click', closeTaskModal);
    document.getElementById('cancel-btn').addEventListener('click', closeTaskModal);
    document.getElementById('close-detail-modal-btn').addEventListener('click', closeDetailModal);
    
    // 表单提交
    document.getElementById('task-form').addEventListener('submit', handleFormSubmit);
    
    // 任务详情模态框操作
    document.getElementById('edit-task-btn').addEventListener('click', editCurrentTask);
    document.getElementById('delete-task-btn').addEventListener('click', deleteCurrentTask);
    
    // 时间线控制
    document.getElementById('zoom-in-btn').addEventListener('click', zoomIn);
    document.getElementById('zoom-out-btn').addEventListener('click', zoomOut);
    document.getElementById('today-btn').addEventListener('click', goToToday);
    document.getElementById('prev-week-btn').addEventListener('click', goToPrevWeek);
    document.getElementById('next-week-btn').addEventListener('click', goToNextWeek);
    
    // 点击模态框外部关闭
    document.getElementById('task-modal').addEventListener('click', function(e) {
        if (e.target === this) closeTaskModal();
    });
    
    document.getElementById('task-detail-modal').addEventListener('click', function(e) {
        if (e.target === this) closeDetailModal();
    });
    
    // 拖拽相关
    setupDragAndDrop();
}

// 数据管理
function loadSampleData() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    tasks = [
        {
            id: generateId(),
            title: '完成项目需求文档',
            description: '编写详细的项目需求文档，包括功能描述、用户故事和技术规格。',
            priority: 'high',
            status: 'done',
            startDate: formatDate(yesterday),
            dueDate: formatDate(today),
            tags: ['文档', '重要'],
            dependencies: [],
            createdAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: '设计数据库模型',
            description: '设计数据库表结构和关系模型，确保数据完整性和性能。',
            priority: 'high',
            status: 'in-progress',
            startDate: formatDate(today),
            dueDate: formatDate(tomorrow),
            tags: ['数据库', '核心功能'],
            dependencies: [],
            createdAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: '实现用户认证功能',
            description: '开发用户登录、注册和密码重置功能，使用 JWT 进行身份验证。',
            priority: 'medium',
            status: 'todo',
            startDate: formatDate(tomorrow),
            dueDate: formatDate(nextWeek),
            tags: ['安全', '用户管理'],
            dependencies: [],
            createdAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: '编写单元测试',
            description: '为核心功能编写单元测试，确保代码质量和功能正确性。',
            priority: 'low',
            status: 'todo',
            startDate: formatDate(tomorrow),
            dueDate: formatDate(nextWeek),
            tags: ['测试', '质量保证'],
            dependencies: [],
            createdAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: '代码审查',
            description: '对已完成的代码进行审查，确保符合编码规范和最佳实践。',
            priority: 'medium',
            status: 'todo',
            startDate: formatDate(nextWeek),
            dueDate: formatDate(new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000)),
            tags: ['代码质量', '团队协作'],
            dependencies: [],
            createdAt: new Date().toISOString()
        },
        {
            id: generateId(),
            title: '过期任务示例',
            description: '这是一个已过期的任务示例。',
            priority: 'high',
            status: 'todo',
            startDate: formatDate(new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000)),
            dueDate: formatDate(new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000)),
            tags: ['示例', '过期'],
            dependencies: [],
            createdAt: new Date().toISOString()
        }
    ];
    
    // 设置依赖关系
    tasks[3].dependencies = [tasks[2].id]; // 单元测试依赖用户认证
    tasks[4].dependencies = [tasks[1].id, tasks[2].id]; // 代码审查依赖数据库设计和用户认证
}

function generateId() {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseDate(dateStr) {
    if (!dateStr) return null;
    return new Date(dateStr);
}

function isOverdue(dueDate) {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    return due < today;
}

function isToday(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    const date = new Date(dateStr);
    return today.toDateString() === date.toDateString();
}

// 视图管理
function switchView(view) {
    currentView = view;
    
    // 更新按钮状态
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === view) {
            btn.classList.add('active');
        }
    });
    
    // 更新视图显示
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
    });
    document.getElementById(`${view}-view`).classList.add('active');
    
    // 渲染对应视图
    if (view === 'timeline') {
        renderTimeline();
    }
}

// 渲染所有视图
function renderAllViews() {
    renderKanban();
    renderTimeline();
}

// 看板视图渲染
function renderKanban() {
    // 按状态分组任务
    const todoTasks = filterTasksByStatus('todo');
    const inProgressTasks = filterTasksByStatus('in-progress');
    const doneTasks = filterTasksByStatus('done');
    
    // 渲染各列
    renderTaskColumn('todo', todoTasks);
    renderTaskColumn('in-progress', inProgressTasks);
    renderTaskColumn('done', doneTasks);
    
    // 更新计数
    updateTaskCounts();
}

function filterTasksByStatus(status) {
    return tasks
        .filter(task => task.status === status)
        .sort((a, b) => {
            // 智能排序：先按优先级，再按截止日期
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
            
            if (priorityDiff !== 0) return priorityDiff;
            
            // 如果优先级相同，按截止日期排序
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        });
}

function renderTaskColumn(status, taskList) {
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
        const taskCard = createTaskCard(task);
        container.appendChild(taskCard);
    });
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = `task-card ${isOverdue(task.dueDate) ? 'overdue' : ''}`;
    card.dataset.taskId = task.id;
    card.dataset.status = task.status;
    card.draggable = true;
    
    // 优先级徽章
    const priorityBadgeClass = `priority-badge priority-${task.priority}`;
    const priorityText = { low: '低', medium: '中', high: '高' }[task.priority];
    
    // 标签
    const tagsHtml = task.tags && task.tags.length > 0 
        ? task.tags.map(tag => `<span class="tag">${tag}</span>`).join('') 
        : '';
    
    // 依赖关系
    const dependenciesHtml = renderDependencies(task);
    
    // 截止日期显示
    let dueDateHtml = '';
    if (task.dueDate) {
        const overdue = isOverdue(task.dueDate);
        const today = isToday(task.dueDate);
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
    
    // 描述（截断显示）
    const descriptionHtml = task.description 
        ? `<div class="task-description">${truncateText(task.description, 100)}</div>` 
        : '';
    
    card.innerHTML = `
        <div class="task-header">
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
            <span class="${priorityBadgeClass}">${priorityText}</span>
        </div>
        ${descriptionHtml}
        <div class="task-meta">
            ${dueDateHtml}
        </div>
        ${tagsHtml ? `<div class="task-tags">${tagsHtml}</div>` : ''}
        ${dependenciesHtml}
    `;
    
    // 点击事件
    card.addEventListener('click', function(e) {
        if (!e.target.closest('.dependency-item')) {
            openTaskDetail(task.id);
        }
    });
    
    return card;
}

function renderDependencies(task) {
    if (!task.dependencies || task.dependencies.length === 0) {
        return '';
    }
    
    const dependencies = task.dependencies.map(depId => {
        const depTask = tasks.find(t => t.id === depId);
        if (!depTask) return '';
        
        const isDone = depTask.status === 'done';
        const statusClass = isDone ? 'done' : 'pending';
        const itemClass = !isDone ? 'blocked' : '';
        
        return `
            <div class="dependency-item ${itemClass}" data-dep-id="${depId}">
                <span class="dependency-status ${statusClass}"></span>
                ${escapeHtml(depTask.title)}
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
}

function truncateText(text, maxLength) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateTaskCounts() {
    const todoCount = tasks.filter(t => t.status === 'todo').length;
    const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
    const doneCount = tasks.filter(t => t.status === 'done').length;
    
    document.getElementById('todo-count').textContent = todoCount;
    document.getElementById('in-progress-count').textContent = inProgressCount;
    document.getElementById('done-count').textContent = doneCount;
}

// 拖拽功能
function setupDragAndDrop() {
    // 事件委托，处理动态添加的任务卡片
    document.addEventListener('dragstart', function(e) {
        if (e.target.classList.contains('task-card')) {
            draggedTask = e.target;
            e.target.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', e.target.dataset.taskId);
        }
    });
    
    document.addEventListener('dragend', function(e) {
        if (e.target.classList.contains('task-card')) {
            e.target.classList.remove('dragging');
            draggedTask = null;
            
            // 清除所有列的 drag-over 状态
            document.querySelectorAll('.kanban-column').forEach(col => {
                col.classList.remove('drag-over');
            });
        }
    });
    
    // 列的拖拽事件
    document.querySelectorAll('.kanban-column').forEach(column => {
        column.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            this.classList.add('drag-over');
        });
        
        column.addEventListener('dragleave', function(e) {
            if (!this.contains(e.relatedTarget)) {
                this.classList.remove('drag-over');
            }
        });
        
        column.addEventListener('drop', function(e) {
            e.preventDefault();
            this.classList.remove('drag-over');
            
            const taskId = e.dataTransfer.getData('text/plain');
            const newStatus = this.dataset.status;
            
            moveTask(taskId, newStatus);
        });
    });
    
    // 任务列表的拖拽排序（在同一列内）
    document.querySelectorAll('.task-list').forEach(list => {
        list.addEventListener('dragover', function(e) {
            e.preventDefault();
            const afterElement = getDragAfterElement(this, e.clientY);
            const dragging = document.querySelector('.dragging');
            
            if (afterElement == null) {
                this.appendChild(dragging);
            } else {
                this.insertBefore(dragging, afterElement);
            }
        });
    });
}

function getDragAfterElement(container, y) {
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
}

function moveTask(taskId, newStatus) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        // 检查依赖关系
        if (newStatus !== 'todo' && !canStartTask(task)) {
            showNotification('任务无法开始', '存在未完成的前置任务');
            renderKanban(); // 重新渲染以恢复原始位置
            return;
        }
        
        // 检查任务是否从非完成状态变为完成状态
        const wasNotDone = task.status !== 'done';
        const isNowDone = newStatus === 'done';
        
        task.status = newStatus;
        
        // 如果任务刚被标记为完成，清除提醒记录
        if (wasNotDone && isNowDone) {
            clearTaskReminders(taskId);
            showNotification('任务完成', `"${task.title}" 已标记为完成`);
        }
        
        renderAllViews();
        saveTasks();
    }
}

function canStartTask(task) {
    if (!task.dependencies || task.dependencies.length === 0) {
        return true;
    }
    
    // 检查所有依赖任务是否已完成
    return task.dependencies.every(depId => {
        const depTask = tasks.find(t => t.id === depId);
        return depTask && depTask.status === 'done';
    });
}

// 时间线视图渲染
function renderTimeline() {
    renderTimelineDates();
    renderTimelineTasks();
    renderTimelineRows();
    updateTodayLine();
}

function renderTimelineDates() {
    const container = document.getElementById('timeline-dates');
    container.innerHTML = '';
    
    // 显示当前日期前后各 14 天，共 29 天
    const startDate = new Date(currentDate);
    startDate.setDate(startDate.getDate() - 14);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // 根据缩放级别调整日期宽度
    const dayWidth = getDayWidth();
    
    for (let i = 0; i < 29; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);
        
        const isTodayDate = date.toDateString() === today.toDateString();
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        
        const dateElement = document.createElement('div');
        dateElement.className = `timeline-date ${isTodayDate ? 'today' : ''} ${isWeekend ? 'weekend' : ''}`;
        dateElement.style.minWidth = `${dayWidth}px`;
        
        const dayNames = ['日', '一', '二', '三', '四', '五', '六'];
        
        dateElement.innerHTML = `
            <div class="timeline-date-label">周${dayNames[date.getDay()]}</div>
            <div class="timeline-date-value">${date.getDate()}</div>
        `;
        
        container.appendChild(dateElement);
    }
}

function getDayWidth() {
    const baseWidth = 120;
    return Math.round(baseWidth * (zoomLevel / 100));
}

function renderTimelineTasks() {
    const container = document.getElementById('timeline-task-list');
    container.innerHTML = '';
    
    // 按开始日期排序
    const sortedTasks = [...tasks].sort((a, b) => {
        if (!a.startDate) return 1;
        if (!b.startDate) return -1;
        return new Date(a.startDate) - new Date(b.startDate);
    });
    
    sortedTasks.forEach(task => {
        const taskItem = document.createElement('div');
        taskItem.className = `timeline-task-item ${isOverdue(task.dueDate) ? 'overdue' : ''}`;
        taskItem.dataset.taskId = task.id;
        
        // 状态颜色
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
            <div class="timeline-task-title">${escapeHtml(task.title)}</div>
            <div class="timeline-task-meta">
                <span style="color: ${statusColors[task.status]}">${statusTexts[task.status]}</span>
                ${task.startDate ? `<span>开始: ${formatDisplayDate(task.startDate)}</span>` : ''}
                ${task.dueDate ? `<span>截止: ${formatDisplayDate(task.dueDate)}</span>` : ''}
            </div>
        `;
        
        taskItem.addEventListener('click', () => openTaskDetail(task.id));
        container.appendChild(taskItem);
    });
}

function formatDisplayDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', { 
        month: 'numeric', 
        day: 'numeric' 
    });
}

function renderTimelineRows() {
    const container = document.getElementById('timeline-rows');
    container.innerHTML = '';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const startDate = new Date(currentDate);
    startDate.setDate(startDate.getDate() - 14);
    
    const dayWidth = getDayWidth();
    
    // 为每个任务创建一行
    tasks.forEach(task => {
        const row = document.createElement('div');
        row.className = 'timeline-row';
        row.dataset.taskId = task.id;
        
        // 创建日期单元格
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
        
        // 创建任务条
        const taskBar = createTimelineTaskBar(task, startDate, dayWidth);
        if (taskBar) {
            row.appendChild(taskBar);
        }
        
        container.appendChild(row);
    });
}

function createTimelineTaskBar(task, startDate, dayWidth) {
    if (!task.startDate || !task.dueDate) {
        return null;
    }
    
    const taskStart = new Date(task.startDate);
    const taskEnd = new Date(task.dueDate);
    
    // 计算任务在时间线上的位置
    const daysDiffStart = Math.floor((taskStart - startDate) / (1000 * 60 * 60 * 24));
    const daysDiffEnd = Math.floor((taskEnd - startDate) / (1000 * 60 * 60 * 24));
    
    // 如果任务在显示范围之外，不显示
    if (daysDiffEnd < 0 || daysDiffStart > 28) {
        return null;
    }
    
    // 计算实际显示的位置和宽度
    const displayStart = Math.max(daysDiffStart, 0);
    const displayEnd = Math.min(daysDiffEnd, 28);
    
    const left = displayStart * dayWidth;
    const width = (displayEnd - displayStart + 1) * dayWidth - 20; // 减去边距
    
    // 确保宽度至少为最小宽度
    const minWidth = 60;
    const finalWidth = Math.max(width, minWidth);
    
    const taskBar = document.createElement('div');
    taskBar.className = `timeline-task-bar ${isOverdue(task.dueDate) ? 'overdue' : ''}`;
    taskBar.dataset.taskId = task.id;
    taskBar.dataset.status = task.status;
    taskBar.style.left = `${left + 10}px`;
    taskBar.style.width = `${finalWidth}px`;
    
    // 只在宽度足够时显示标题
    if (finalWidth > 100) {
        taskBar.innerHTML = `<span>${escapeHtml(task.title)}</span>`;
    }
    
    taskBar.addEventListener('click', () => openTaskDetail(task.id));
    
    return taskBar;
}

function updateTodayLine() {
    const todayLine = document.getElementById('today-line');
    const startDate = new Date(currentDate);
    startDate.setDate(startDate.getDate() - 14);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const daysDiff = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
    const dayWidth = getDayWidth();
    
    if (daysDiff >= 0 && daysDiff <= 28) {
        const left = daysDiff * dayWidth + dayWidth / 2;
        todayLine.style.left = `${left}px`;
        todayLine.style.display = 'block';
    } else {
        todayLine.style.display = 'none';
    }
}

// 时间线控制函数
function zoomIn() {
    if (zoomLevel < 200) {
        zoomLevel += 25;
        updateZoomDisplay();
        renderTimeline();
    }
}

function zoomOut() {
    if (zoomLevel > 50) {
        zoomLevel -= 25;
        updateZoomDisplay();
        renderTimeline();
    }
}

function updateZoomDisplay() {
    document.getElementById('zoom-level').textContent = `${zoomLevel}%`;
}

function goToToday() {
    currentDate = new Date();
    renderTimeline();
}

function goToPrevWeek() {
    currentDate.setDate(currentDate.getDate() - 7);
    renderTimeline();
}

function goToNextWeek() {
    currentDate.setDate(currentDate.getDate() + 7);
    renderTimeline();
}

// 任务管理
function openNewTaskModal() {
    editingTaskId = null;
    document.getElementById('modal-title').textContent = '新建任务';
    document.getElementById('task-form').reset();
    
    // 设置默认日期
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    document.getElementById('task-start-date').value = formatDate(today);
    document.getElementById('task-due-date').value = formatDate(tomorrow);
    document.getElementById('task-id').value = '';
    
    // 渲染依赖选择器
    renderDependenciesSelector();
    
    openTaskModal();
}

function openEditTaskModal(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    editingTaskId = taskId;
    document.getElementById('modal-title').textContent = '编辑任务';
    
    // 填充表单
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-description').value = task.description || '';
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-status').value = task.status;
    document.getElementById('task-start-date').value = task.startDate || '';
    document.getElementById('task-due-date').value = task.dueDate || '';
    document.getElementById('task-tags').value = task.tags ? task.tags.join(', ') : '';
    
    // 渲染依赖选择器（排除当前任务）
    renderDependenciesSelector(taskId);
    
    openTaskModal();
}

function renderDependenciesSelector(excludeTaskId = null) {
    const container = document.getElementById('task-dependencies');
    container.innerHTML = '';
    
    // 获取可用的任务（排除当前编辑的任务）
    const availableTasks = tasks.filter(t => t.id !== excludeTaskId);
    
    if (availableTasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-text">暂无可用的前置任务</div></div>';
        return;
    }
    
    // 获取当前编辑任务的依赖（如果是编辑模式）
    let currentDependencies = [];
    if (editingTaskId) {
        const currentTask = tasks.find(t => t.id === editingTaskId);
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
            <span class="dependency-label">${escapeHtml(task.title)}</span>
            <span class="dependency-status-badge ${isDone ? 'done' : 'pending'}">
                ${isDone ? '已完成' : '未完成'}
            </span>
        `;
        
        // 点击切换选择
        option.addEventListener('click', function(e) {
            if (e.target.type !== 'checkbox') {
                const checkbox = this.querySelector('.dependency-checkbox');
                checkbox.checked = !checkbox.checked;
            }
            this.classList.toggle('selected');
        });
        
        container.appendChild(option);
    });
}

function handleFormSubmit(e) {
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
        dependencies: getSelectedDependencies()
    };
    
    if (!taskData.title) {
        showNotification('错误', '请输入任务标题');
        return;
    }
    
    let taskMarkedComplete = false;
    let taskTitle = taskData.title;
    
    if (editingTaskId) {
        // 编辑模式
        const taskIndex = tasks.findIndex(t => t.id === editingTaskId);
        if (taskIndex !== -1) {
            const oldTask = tasks[taskIndex];
            // 检查是否从非完成状态变为完成状态
            const wasNotDone = oldTask.status !== 'done';
            const isNowDone = taskData.status === 'done';
            
            if (wasNotDone && isNowDone) {
                taskMarkedComplete = true;
                clearTaskReminders(editingTaskId);
            }
            
            // 检查日期或优先级是否变化，如果变化则需要重新评估提醒
            const dateOrPriorityChanged = 
                oldTask.dueDate !== taskData.dueDate || 
                oldTask.priority !== taskData.priority;
            
            if (dateOrPriorityChanged && !isNowDone) {
                // 清除旧的提醒记录，让新的条件重新触发
                clearTaskReminders(editingTaskId);
            }
            
            tasks[taskIndex] = {
                ...oldTask,
                ...taskData,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
        // 新建模式
        const newTask = {
            id: generateId(),
            ...taskData,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }
    
    closeTaskModal();
    renderAllViews();
    saveTasks();
    
    if (taskMarkedComplete) {
        showNotification('任务完成', `"${taskTitle}" 已标记为完成`);
    } else {
        showNotification('成功', editingTaskId ? '任务已更新' : '任务已创建');
    }
}

function getSelectedDependencies() {
    const checkboxes = document.querySelectorAll('.dependency-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// 清除任务的提醒记录
function clearTaskReminders(taskId) {
    // 移除该任务的所有提醒记录
    const keysToRemove = [];
    for (const key in remindedTasks) {
        if (key.startsWith(`${taskId}_`)) {
            keysToRemove.push(key);
        }
    }
    
    keysToRemove.forEach(key => {
        delete remindedTasks[key];
    });
    
    // 保存更新后的提醒记录
    try {
        localStorage.setItem('chronogrid_reminded', JSON.stringify(remindedTasks));
    } catch (e) {
        console.error('保存提醒记录失败:', e);
    }
}

function deleteTask(taskId) {
    const index = tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
        // 删除任务
        tasks.splice(index, 1);
        
        // 同时删除其他任务对该任务的依赖
        tasks.forEach(task => {
            if (task.dependencies) {
                task.dependencies = task.dependencies.filter(depId => depId !== taskId);
            }
        });
        
        // 清除该任务的提醒记录
        clearTaskReminders(taskId);
        
        renderAllViews();
        saveTasks();
    }
}

// 任务详情模态框
function openTaskDetail(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    currentDetailTaskId = taskId;
    document.getElementById('detail-task-title').textContent = task.title;
    
    const container = document.getElementById('task-detail-content');
    
    // 优先级和状态文本
    const priorityTexts = { low: '低', medium: '中', high: '高' };
    const statusTexts = { 
        'todo': '待办', 
        'in-progress': '进行中', 
        'done': '已完成' 
    };
    
    // 构建依赖列表
    let dependenciesHtml = '';
    if (task.dependencies && task.dependencies.length > 0) {
        const deps = task.dependencies.map(depId => {
            const depTask = tasks.find(t => t.id === depId);
            if (!depTask) return '';
            const isDone = depTask.status === 'done';
            return `<div class="dependency-item ${!isDone ? 'blocked' : ''}">
                <span class="dependency-status ${isDone ? 'done' : 'pending'}"></span>
                ${escapeHtml(depTask.title)} (${isDone ? '已完成' : '未完成'})
            </div>`;
        }).join('');
        
        dependenciesHtml = `
            <div class="detail-section">
                <div class="detail-label">前置任务</div>
                ${deps}
            </div>
        `;
    }
    
    // 构建标签列表
    let tagsHtml = '';
    if (task.tags && task.tags.length > 0) {
        const tags = task.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
        tagsHtml = `
            <div class="detail-section">
                <div class="detail-label">标签</div>
                <div class="detail-tags">${tags}</div>
            </div>
        `;
    }
    
    // 检查是否过期
    const overdue = isOverdue(task.dueDate);
    
    container.innerHTML = `
        <div class="detail-section">
            <div class="detail-label">描述</div>
            <div class="detail-value">${task.description ? escapeHtml(task.description) : '暂无描述'}</div>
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
            <div class="detail-value">${formatFullDate(task.startDate)}</div>
        </div>
        ` : ''}
        
        ${task.dueDate ? `
        <div class="detail-section">
            <div class="detail-label">截止日期</div>
            <div class="detail-value ${overdue ? 'status-in-progress' : ''}">
                ${formatFullDate(task.dueDate)}
                ${overdue ? ' (已过期)' : ''}
            </div>
        </div>
        ` : ''}
        
        ${tagsHtml}
        ${dependenciesHtml}
    `;
    
    // 显示模态框
    document.getElementById('task-detail-modal').classList.add('active');
}

function formatFullDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', { 
        year: 'numeric',
        month: 'long', 
        day: 'numeric',
        weekday: 'long'
    });
}

function closeDetailModal() {
    document.getElementById('task-detail-modal').classList.remove('active');
    currentDetailTaskId = null;
}

function editCurrentTask() {
    if (currentDetailTaskId) {
        closeDetailModal();
        openEditTaskModal(currentDetailTaskId);
    }
}

function deleteCurrentTask() {
    if (currentDetailTaskId) {
        if (confirm('确定要删除这个任务吗？')) {
            deleteTask(currentDetailTaskId);
            closeDetailModal();
            showNotification('成功', '任务已删除');
        }
    }
}

// 模态框控制
function openTaskModal() {
    document.getElementById('task-modal').classList.add('active');
}

function closeTaskModal() {
    document.getElementById('task-modal').classList.remove('active');
    editingTaskId = null;
}

// 提醒功能
function startReminderCheck() {
    // 立即检查一次
    checkReminders();
    
    // 每分钟检查一次
    setInterval(checkReminders, 60 * 1000);
    
    // 页面可见性变化时重新检查（用户回来时立即检查）
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
            checkReminders();
        }
    });
}

function checkReminders() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = formatDate(today);
    
    tasks.forEach(task => {
        if (task.status === 'done' || !task.dueDate) return;
        
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        
        const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        
        // 根据优先级决定提醒类型
        let reminderType = null;
        let reminderMessage = '';
        let reminderPriority = 0;
        
        if (daysUntilDue < 0) {
            // 已过期 - 所有优先级都提醒，高优先级更频繁
            reminderType = 'overdue';
            reminderMessage = '任务已过期！';
            reminderPriority = task.priority === 'high' ? 3 : (task.priority === 'medium' ? 2 : 1);
        } else if (daysUntilDue === 0) {
            // 今天截止
            reminderType = 'today';
            reminderMessage = '任务今天截止！';
            reminderPriority = task.priority === 'high' ? 3 : (task.priority === 'medium' ? 2 : 1);
        } else if (daysUntilDue === 1) {
            // 明天截止 - 只提醒中高优先级
            if (task.priority === 'high' || task.priority === 'medium') {
                reminderType = 'tomorrow';
                reminderMessage = '任务明天截止';
                reminderPriority = task.priority === 'high' ? 2 : 1;
            }
        } else if (daysUntilDue === 3 && task.priority === 'high') {
            // 3天后截止 - 只提醒高优先级
            reminderType = 'three_days';
            reminderMessage = '任务将在3天后截止';
            reminderPriority = 1;
        }
        
        // 如果需要提醒，检查是否已经提醒过
        if (reminderType && shouldSendReminder(task.id, reminderType, todayStr, reminderPriority)) {
            showReminder(task, reminderType, reminderMessage, reminderPriority);
            recordReminder(task.id, reminderType, todayStr);
        }
    });
}

function shouldSendReminder(taskId, reminderType, todayStr, priority) {
    const key = `${taskId}_${reminderType}`;
    
    // 如果没有记录过，直接发送
    if (!remindedTasks[key]) {
        return true;
    }
    
    const lastReminder = remindedTasks[key];
    
    // 不同类型的提醒有不同的频率
    if (reminderType === 'overdue') {
        // 已过期任务：
        // - 高优先级：每小时提醒一次（这里简化为每天多次，实际可以更复杂）
        // - 中优先级：每天提醒一次
        // - 低优先级：每2天提醒一次
        if (priority >= 3) {
            // 高优先级过期任务：每次检查都提醒（但实际使用时可以限制频率）
            // 这里简化为：如果距离上次提醒超过1小时，就提醒
            const lastTime = new Date(lastReminder.timestamp);
            const now = new Date();
            return (now - lastTime) > (60 * 60 * 1000); // 1小时
        } else if (priority >= 2) {
            // 中优先级：每天提醒一次
            return lastReminder.date !== todayStr;
        } else {
            // 低优先级：每2天提醒一次
            const lastDate = new Date(lastReminder.date);
            const today = new Date(todayStr);
            const daysDiff = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
            return daysDiff >= 2;
        }
    } else {
        // 其他类型的提醒（今天、明天、3天）：每天只提醒一次
        return lastReminder.date !== todayStr;
    }
}

function recordReminder(taskId, reminderType, todayStr) {
    const key = `${taskId}_${reminderType}`;
    remindedTasks[key] = {
        date: todayStr,
        timestamp: new Date().toISOString()
    };
    
    // 保存提醒记录到 localStorage（可选，跨会话保持）
    try {
        localStorage.setItem('chronogrid_reminded', JSON.stringify(remindedTasks));
    } catch (e) {
        console.error('保存提醒记录失败:', e);
    }
}

function showReminder(task, type, message, priority) {
    console.log(`提醒 [${type} (优先级${priority})]: ${task.title}`);
    
    // 根据优先级设置不同的图标和颜色
    let icon = '🔔';
    let title = '任务提醒';
    
    if (type === 'overdue') {
        icon = '⚠️';
        title = '任务过期';
    } else if (type === 'today') {
        icon = '⏰';
        title = '今日任务';
    } else if (type === 'tomorrow') {
        icon = '📅';
        title = '明日提醒';
    }
    
    // 构建通知消息
    let fullMessage = message;
    if (task.dueDate) {
        const dueDate = new Date(task.dueDate);
        const formattedDate = dueDate.toLocaleDateString('zh-CN', { 
            month: 'short', 
            day: 'numeric' 
        });
        fullMessage = `${task.title} - ${message}（${formattedDate}）`;
    }
    
    // 显示通知
    showNotificationWithIcon(title, fullMessage, icon, priority);
    
    // 如果浏览器支持，也尝试使用浏览器通知
    try {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, {
                body: fullMessage,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">' + icon + '</text></svg>'
            });
        }
    } catch (e) {
        console.error('浏览器通知失败:', e);
    }
}

function showNotificationWithIcon(title, message, icon, priority) {
    // 检查是否已存在相同的通知
    const existingNotifications = document.querySelectorAll('.notification');
    for (let notif of existingNotifications) {
        const notifTitle = notif.querySelector('.notification-title').textContent;
        const notifMessage = notif.querySelector('.notification-message').textContent;
        if (notifTitle === title && notifMessage === message) {
            return; // 避免重复显示
        }
    }
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    
    // 根据优先级设置不同的样式
    let borderColor = 'var(--gray-600)';
    if (priority >= 3) {
        borderColor = 'var(--red-500)';
        notification.style.backgroundColor = 'var(--red-50)';
    } else if (priority >= 2) {
        borderColor = 'var(--orange-500)';
        notification.style.backgroundColor = 'var(--orange-50)';
    }
    
    notification.style.borderLeftColor = borderColor;
    
    notification.innerHTML = `
        <span class="notification-icon">${icon}</span>
        <div class="notification-content">
            <div class="notification-title">${escapeHtml(title)}</div>
            <div class="notification-message">${escapeHtml(message)}</div>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // 根据优先级设置不同的显示时间
    let displayTime = 5000; // 默认5秒
    if (priority >= 3) {
        displayTime = 10000; // 高优先级10秒
    } else if (priority >= 2) {
        displayTime = 7000; // 中优先级7秒
    }
    
    // 自动关闭
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, displayTime);
    
    // 添加退出动画样式（如果还没有）
    if (!document.getElementById('slide-out-style')) {
        const style = document.createElement('style');
        style.id = 'slide-out-style';
        style.textContent = `
            @keyframes slideOut {
                from {
                    opacity: 1;
                    transform: translateX(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(100px);
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// 通知功能
function showNotification(title, message) {
    // 检查是否已存在相同的通知
    const existingNotifications = document.querySelectorAll('.notification');
    for (let notif of existingNotifications) {
        const notifTitle = notif.querySelector('.notification-title').textContent;
        const notifMessage = notif.querySelector('.notification-message').textContent;
        if (notifTitle === title && notifMessage === message) {
            return; // 避免重复显示
        }
    }
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <span class="notification-icon">🔔</span>
        <div class="notification-content">
            <div class="notification-title">${escapeHtml(title)}</div>
            <div class="notification-message">${escapeHtml(message)}</div>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // 3秒后自动关闭
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
    
    // 添加退出动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideOut {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100px);
            }
        }
    `;
    if (!document.getElementById('slide-out-style')) {
        style.id = 'slide-out-style';
        document.head.appendChild(style);
    }
}

// 数据持久化（使用 localStorage）
function saveTasks() {
    try {
        localStorage.setItem('chronogrid_tasks', JSON.stringify(tasks));
    } catch (e) {
        console.error('保存任务失败:', e);
    }
}

function loadTasks() {
    try {
        const saved = localStorage.getItem('chronogrid_tasks');
        if (saved) {
            tasks = JSON.parse(saved);
            return true;
        }
    } catch (e) {
        console.error('加载任务失败:', e);
    }
    return false;
}

// 加载提醒记录
function loadRemindedTasks() {
    try {
        const saved = localStorage.getItem('chronogrid_reminded');
        if (saved) {
            remindedTasks = JSON.parse(saved);
        }
    } catch (e) {
        console.error('加载提醒记录失败:', e);
    }
}

// 请求浏览器通知权限
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        // 当用户首次交互时请求权限（在点击事件中）
        // 这里设置一个事件监听器，在用户首次点击时请求
        const requestPermission = function() {
            Notification.requestPermission().then(permission => {
                console.log('通知权限:', permission);
            });
            // 移除事件监听器
            document.removeEventListener('click', requestPermission);
        };
        
        // 只在用户首次交互时请求
        document.addEventListener('click', requestPermission, { once: true });
    }
}

// 初始化时尝试从 localStorage 加载任务
(function() {
    // 加载任务数据
    if (!loadTasks()) {
        // 如果没有保存的数据，使用示例数据
        loadSampleData();
    }
    
    // 加载提醒记录
    loadRemindedTasks();
    
    // 请求通知权限
    requestNotificationPermission();
})();