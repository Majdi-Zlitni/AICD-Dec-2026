import TaskItem from "./TaskItem.jsx";

function TaskList({ tasks, priorityFilter, onPriorityFilterChange, onCompleteTask, onReopenTask, onUpdateTask, onChangePriority, prioritySavingTaskId, onDeleteTask }) {
  return (
    <section className="mt-6">
      <div>
        <label htmlFor="priority-filter" className="mb-1 block font-medium">
          Filter by priority
        </label>
        <select
          id="priority-filter"
          value={priorityFilter}
          onChange={(event) => onPriorityFilterChange(event.target.value)}
          className="w-full border px-2 py-1"
        >
          {["All", "Low", "Medium", "High", "Critical"].map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>

      {tasks.length === 0 ? (
        <p className="mt-4">{priorityFilter === "All" ? "No tasks yet." : "No tasks match this priority."}</p>
      ) : (
        <>
          <h2 className="mb-3 mt-4 text-xl font-semibold">Tasks</h2>

          <ul className="space-y-3">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onCompleteTask={onCompleteTask}
                onReopenTask={onReopenTask}
                onUpdateTask={onUpdateTask}
                onChangePriority={onChangePriority}
                isPrioritySaving={prioritySavingTaskId === task.id}
                onDeleteTask={onDeleteTask}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default TaskList;
