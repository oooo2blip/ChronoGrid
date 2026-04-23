// ChronoGrid - 任务调度器 JavaScript 核心逻辑 (重构后)

let tasks = State.tasks;
let currentView = State.currentView;
let zoomLevel = State.zoomLevel;
let currentDate = State.currentDate;
let editingTaskId = State.editingTaskId;
let currentDetailTaskId = State.currentDetailTaskId;
let draggedTask = State.draggedTask;
let remindedTasks = State.remindedTasks;

function synchronizeGlobalState() {
    tasks = State.tasks;
    currentView = State.currentView;
    zoomLevel = State.zoomLevel;
    currentDate = State.currentDate;
    editingTaskId = State.editingTaskId;
    currentDetailTaskId = State.currentDetailTaskId;
    draggedTask = State.draggedTask;
    remindedTasks = State.remindedTasks;
}

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    renderAllViews();
    startReminderCheck();
});

function initializeApp() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    document.getElementById('task-start-date').value = Utils.formatDate(today);
    document.getElementById('task-due-date').value = Utils.formatDate(tomorrow);
}

function setupEventListeners() {
    document.getElementById('kanban-view-btn').addEventListener('click', () => switchView('kanban'));
    document.getElementById('timeline-view-btn').addEventListener('click', () => switchView('timeline'));
    
    document.getElementById('add-task-btn').addEventListener('click', openNewTaskModal);
    
    document.getElementById('close-modal-btn').addEventListener('click', closeTaskModal);
    document.getElementById('cancel-btn').addEventListener('click', closeTaskModal);
    document.getElementById('close-detail-modal-btn').addEventListener('click', closeDetailModal);
    
    document.getElementById('task-form').addEventListener('submit', handleFormSubmit);
    
    document.getElementById('edit-task-btn').addEventListener('click', editCurrentTask);
    document.getElementById('delete-task-btn').addEventListener('click', deleteCurrentTask);
    
    document.getElementById('zoom-in-btn').addEventListener('click', zoomIn);
    document.getElementById('zoom-out-btn').addEventListener('click', zoomOut);
    document.getElementById('today-btn').addEventListener('click', goToToday);
    document.getElementById('prev-week-btn').addEventListener('click', goToPrevWeek);
    document.getElementById('next-week-btn').addEventListener('click', goToNextWeek);
    
    document.getElementById('task-modal').addEventListener('click', function(e) {
        if (e.target === this) closeTaskModal();
    });
    
    document.getElementById('task-detail-modal').addEventListener('click', function(e) {
        if (e.target === this) closeDetailModal();
    });
    
    DragDrop.setup();
    
    setupStatePanelListeners();
}

function setupStatePanelListeners() {
    document.getElementById('state-toggle-btn').addEventListener('click', toggleStatePanel);
    document.getElementById('close-state-panel').addEventListener('click', closeStatePanel);
    document.getElementById('state-refresh-btn').addEventListener('click', updateStatePanel);
    document.getElementById('state-export-btn').addEventListener('click', exportStateToClipboard);
    
    State.subscribe(function(key, newValue, oldValue) {
        if (['tasks', 'currentView', 'zoomLevel', 'currentDate', 
             'editingTaskId', 'currentDetailTaskId', 'draggedTask', 
             'remindedTasks'].includes(key)) {
            updateStatePanel();
        }
    });
}

function toggleStatePanel() {
    const panel = document.getElementById('state-panel');
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) {
        updateStatePanel();
    }
}

function closeStatePanel() {
    document.getElementById('state-panel').classList.add('hidden');
}

function updateStatePanel() {
    const stats = State.getTaskStats();
    
    const schemaVersion = DataModel.SCHEMA_VERSION;
    document.getElementById('state-schema-version').textContent = `v${schemaVersion}`;
    
    const viewText = State.currentView === 'kanban' ? '看板视图' : '时间线视图';
    document.getElementById('state-current-view').textContent = viewText;
    
    document.getElementById('state-zoom-level').textContent = `${State.zoomLevel}%`;
    
    document.getElementById('state-current-date').textContent = 
        State.currentDate ? State.currentDate.toLocaleDateString('zh-CN') : '-';
    
    document.getElementById('stat-todo').textContent = stats.todo;
    document.getElementById('stat-progress').textContent = stats.inProgress;
    document.getElementById('stat-done').textContent = stats.done;
    document.getElementById('stat-total').textContent = stats.total;
    
    const editingTask = State.editingTaskId ? 
        DataModel.findTaskById(State.tasks, State.editingTaskId) : null;
    document.getElementById('state-editing-task').textContent = 
        editingTask ? editingTask.title : '无';
    
    const detailTask = State.currentDetailTaskId ? 
        DataModel.findTaskById(State.tasks, State.currentDetailTaskId) : null;
    document.getElementById('state-detail-task').textContent = 
        detailTask ? detailTask.title : '无';
    
    document.getElementById('state-dragging').textContent = 
        State.draggedTask ? '拖拽中' : '无';
    
    document.getElementById('state-reminded').textContent = 
        Object.keys(State.remindedTasks).length;
}

function exportStateToClipboard() {
    const stateJson = State.exportState();
    navigator.clipboard.writeText(stateJson).then(function() {
        NotificationSystem.showNotification('成功', '状态已复制到剪贴板');
    }).catch(function(err) {
        NotificationSystem.showNotification('错误', '复制失败: ' + err.message);
    });
    
    State.logState();
}

function loadSampleData() {
    State.tasks = DataModel.loadSampleData();
    synchronizeGlobalState();
}

function generateId() {
    return DataModel.generateId();
}

function formatDate(date) {
    return Utils.formatDate(date);
}

function parseDate(dateStr) {
    return Utils.parseDate(dateStr);
}

function isOverdue(dueDate) {
    return Utils.isOverdue(dueDate);
}

function isToday(dateStr) {
    return Utils.isToday(dateStr);
}

function switchView(view) {
    State.currentView = view;
    
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === view) {
            btn.classList.add('active');
        }
    });
    
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
    });
    document.getElementById(`${view}-view`).classList.add('active');
    
    if (view === 'timeline') {
        renderTimeline();
    }
    
    synchronizeGlobalState();
}

function renderAllViews() {
    renderKanban();
    renderTimeline();
}

function renderKanban() {
    KanbanView.render();
}

function filterTasksByStatus(status) {
    return Utils.filterTasksByStatus(State.tasks, status);
}

function renderTaskColumn(status, taskList) {
    KanbanView.renderTaskColumn(status, taskList);
}

function createTaskCard(task) {
    return KanbanView.createTaskCard(task);
}

function renderDependencies(task) {
    return KanbanView.renderDependencies(task);
}

function truncateText(text, maxLength) {
    return Utils.truncateText(text, maxLength);
}

function escapeHtml(text) {
    return Utils.escapeHtml(text);
}

function updateTaskCounts() {
    KanbanView.updateTaskCounts();
}

function setupDragAndDrop() {
    DragDrop.setup();
}

function moveTask(taskId, newStatus) {
    DragDrop.moveTask(taskId, newStatus);
    synchronizeGlobalState();
}

function canStartTask(task) {
    return DataModel.canStartTask(task, State.tasks);
}

function renderTimeline() {
    TimelineView.render();
}

function renderTimelineDates() {
    TimelineView.renderTimelineDates();
}

function getDayWidth() {
    return TimelineView.getDayWidth();
}

function renderTimelineTasks() {
    TimelineView.renderTimelineTasks();
}

function formatDisplayDate(dateStr) {
    return Utils.formatDisplayDate(dateStr);
}

function renderTimelineRows() {
    TimelineView.renderTimelineRows();
}

function createTimelineTaskBar(task, startDate, dayWidth) {
    return TimelineView.createTimelineTaskBar(task, startDate, dayWidth);
}

function updateTodayLine() {
    TimelineView.updateTodayLine();
}

function zoomIn() {
    TimelineView.zoomIn();
    synchronizeGlobalState();
}

function zoomOut() {
    TimelineView.zoomOut();
    synchronizeGlobalState();
}

function updateZoomDisplay() {
    TimelineView.updateZoomDisplay();
}

function goToToday() {
    TimelineView.goToToday();
    synchronizeGlobalState();
}

function goToPrevWeek() {
    TimelineView.goToPrevWeek();
    synchronizeGlobalState();
}

function goToNextWeek() {
    TimelineView.goToNextWeek();
    synchronizeGlobalState();
}

function openNewTaskModal() {
    TaskForm.openNew();
    synchronizeGlobalState();
}

function openEditTaskModal(taskId) {
    TaskForm.openEdit(taskId);
    synchronizeGlobalState();
}

function renderDependenciesSelector(excludeTaskId = null) {
    TaskForm.renderDependenciesSelector(excludeTaskId);
}

function handleFormSubmit(e) {
    TaskForm.handleSubmit(e);
    synchronizeGlobalState();
}

function getSelectedDependencies() {
    return TaskForm.getSelectedDependencies();
}

function clearTaskReminders(taskId) {
    ReminderEngine.clearTaskReminders(taskId);
    synchronizeGlobalState();
}

function deleteTask(taskId) {
    State.tasks = DataModel.deleteTaskById(State.tasks, taskId);
    ReminderEngine.clearTaskReminders(taskId);
    renderAllViews();
    saveTasks();
    synchronizeGlobalState();
}

function openTaskDetail(taskId) {
    TaskDetail.open(taskId);
    synchronizeGlobalState();
}

function formatFullDate(dateStr) {
    return Utils.formatFullDate(dateStr);
}

function closeDetailModal() {
    TaskDetail.close();
    synchronizeGlobalState();
}

function editCurrentTask() {
    TaskDetail.editCurrent();
    synchronizeGlobalState();
}

function deleteCurrentTask() {
    TaskDetail.deleteCurrent();
    synchronizeGlobalState();
}

function openTaskModal() {
    TaskForm.openModal();
}

function closeTaskModal() {
    TaskForm.closeModal();
    synchronizeGlobalState();
}

function startReminderCheck() {
    ReminderEngine.start();
}

function checkReminders() {
    ReminderEngine.check();
}

function shouldSendReminder(taskId, reminderType, todayStr, priority) {
    return ReminderEngine.shouldSendReminder(taskId, reminderType, todayStr, priority);
}

function recordReminder(taskId, reminderType, todayStr) {
    ReminderEngine.recordReminder(taskId, reminderType, todayStr);
    synchronizeGlobalState();
}

function showReminder(task, type, message, priority) {
    ReminderEngine.showReminder(task, type, message, priority);
}

function showNotificationWithIcon(title, message, icon, priority) {
    NotificationSystem.showWithIcon(title, message, icon, priority);
}

function showNotification(title, message) {
    NotificationSystem.show(title, message);
}

function saveTasks() {
    DataModel.saveTasks(State.tasks);
}

function loadTasks() {
    const result = DataModel.loadTasks();
    if (result.found) {
        State.tasks = result.tasks;
        synchronizeGlobalState();
        return true;
    }
    return false;
}

function loadRemindedTasks() {
    State.remindedTasks = Utils.loadRemindedTasks();
    synchronizeGlobalState();
}

function requestNotificationPermission() {
    Utils.requestNotificationPermission();
}

(function() {
    if (!loadTasks()) {
        loadSampleData();
    }
    
    loadRemindedTasks();
    
    requestNotificationPermission();
})();
