// 🎯 TASK TIME TRACKER - Google Apps Script
// Created for task management with start/end logging

// =====================================
// 🚀 PART 1: START TASK FUNCTION
// =====================================
function startTask() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sourceSheet = ss.getSheetByName("What i need to do");
  const logSheet = ss.getSheetByName("Actual Task Log");
  const ui = SpreadsheetApp.getUi();
  const now = new Date();

  const today = Utilities.formatDate(now, Session.getScriptTimeZone(), "MMM dd, yyyy");
  const day = Utilities.formatDate(now, Session.getScriptTimeZone(), "EEEE");
  const startTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "hh:mm a");

  // ✅ Validate sheets exist
  if (!sourceSheet || !logSheet) {
    ui.alert("❌ Error: Required sheets not found!\n\nPlease ensure these sheets exist:\n• 'What i need to do'\n• 'Actual Task Log'");
    return;
  }

  // 📊 Read tasks from source sheet
  const sourceData = sourceSheet.getDataRange().getValues();
  if (sourceData.length < 2) {
    ui.alert("⚠️ No data found in 'What i need to do' sheet.");
    return;
  }

  const sourceHeader = sourceData[0];
  const dateColIndex = sourceHeader.indexOf("Date");
  const taskColIndex = sourceHeader.indexOf("Task");
  const priorityColIndex = sourceHeader.indexOf("Priority"); // Optional column

  if (dateColIndex === -1 || taskColIndex === -1) {
    ui.alert("❌ Required columns missing!\n\nPlease ensure 'What i need to do' sheet has:\n• 'Date' column\n• 'Task' column");
    return;
  }

  // 🎯 Filter today's tasks
  const todayTasks = sourceData
    .filter((row, idx) => {
      if (idx === 0) return false; // Skip header
      if (!row[dateColIndex]) return false;
      
      try {
        const rowDate = new Date(row[dateColIndex]);
        const formattedRowDate = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "MMM dd, yyyy");
        return formattedRowDate === today;
      } catch (e) {
        return false;
      }
    })
    .map(row => ({
      task: row[taskColIndex],
      priority: priorityColIndex !== -1 ? row[priorityColIndex] : "",
      fullRow: row
    }))
    .filter(item => item.task && item.task.toString().trim() !== "");

  if (todayTasks.length === 0) {
    const response = ui.alert(
      "⚠️ No tasks scheduled for today!",
      `No tasks found for ${today} in 'What i need to do' sheet.\n\nWould you like to add a quick task?`,
      ui.AlertType.YES_NO
    );
    
    if (response === ui.Button.YES) {
      addQuickTask();
    }
    return;
  }

  // 📋 Get existing logs for status display
  const logData = logSheet.getDataRange().getValues();
  
  // 🎨 Create enhanced task display
  const taskDisplayList = todayTasks.map((taskObj, i) => {
    const task = taskObj.task;
    const priority = taskObj.priority ? ` [${taskObj.priority}]` : "";
    
    // Find existing logs for this task today
    const todayLogs = logData.filter(row => 
      row[0] === today && 
      row[4] && 
      row[4].toString().trim() === task.toString().trim()
    );
    
    let statusInfo = "";
    if (todayLogs.length > 0) {
      const lastLog = todayLogs[todayLogs.length - 1];
      const startTime = lastLog[2] || "";
      const endTime = lastLog[3] || "";
      
      if (startTime && !endTime) {
        statusInfo = ` | 🔥 ACTIVE (Started: ${startTime})`;
      } else if (startTime && endTime) {
        const duration = calculateDuration(startTime, endTime);
        statusInfo = ` | ✅ COMPLETED (${duration})`;
      }
    }
    
    return `${i + 1}. ${task}${priority}${statusInfo}`;
  });

  // 💬 Show task selection dialog
  const taskListDisplay = taskDisplayList.join("\n");
  const response = ui.prompt(
    `📋 Today's Tasks - ${today} (${day})`,
    `${taskListDisplay}\n\n🚀 Enter the number of the task you want to START:\n(Type 'q' to add quick task, 'r' to refresh)`,
    ui.ButtonSet.OK_CANCEL
  );

  if (response.getSelectedButton() !== ui.Button.OK) {
    ui.alert("❌ Task selection cancelled.");
    return;
  }

  const userInput = response.getResponseText().trim().toLowerCase();
  
  // Handle special commands
  if (userInput === 'q') {
    addQuickTask();
    return;
  } else if (userInput === 'r') {
    startTask(); // Refresh by calling self
    return;
  }

  const choice = parseInt(userInput, 10);
  if (isNaN(choice) || choice < 1 || choice > todayTasks.length) {
    ui.alert("❌ Invalid input! Please enter a valid task number.");
    return;
  }

  const selectedTask = todayTasks[choice - 1].task;

  // ⚠️ Check if task is already active
  const activeLogs = logData.filter(row => 
    row[0] === today && 
    row[4] && 
    row[4].toString().trim() === selectedTask.toString().trim() &&
    row[2] && !row[3] // Has start time but no end time
  );

  if (activeLogs.length > 0) {
    const continueResponse = ui.alert(
      "⚠️ Task Already Active!",
      `Task "${selectedTask}" is already running since ${activeLogs[0][2]}.\n\nDo you want to start a new session?`,
      ui.AlertType.YES_NO
    );
    
    if (continueResponse !== ui.Button.YES) {
      return;
    }
  }

  // ✅ Log the task start
  logSheet.appendRow([today, day, startTime, "", selectedTask, ""]);
  
  // 🎉 Success message with helpful info
  ui.alert(
    "✅ Task Started Successfully!",
    `📝 Task: "${selectedTask}"\n⏰ Started at: ${startTime}\n📅 Date: ${today}\n\n💡 Tip: Use 'endTask()' function when you're done!`
  );
  
  // 📊 Optional: Show productivity stats
  showQuickStats(logSheet, today);
}

// =====================================
// 🏁 PART 2: END TASK FUNCTION
// =====================================
function endTask() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const logSheet = ss.getSheetByName("Actual Task Log");
  const ui = SpreadsheetApp.getUi();
  const now = new Date();

  const today = Utilities.formatDate(now, Session.getScriptTimeZone(), "MMM dd, yyyy");
  const endTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "hh:mm a");

  if (!logSheet) {
    ui.alert("❌ 'Actual Task Log' sheet not found!");
    return;
  }

  // 🔍 Find active tasks (started but not ended)
  const logData = logSheet.getDataRange().getValues();
  const activeTasks = [];
  
  for (let i = logData.length - 1; i >= 0; i--) {
    const row = logData[i];
    if (row[0] === today && row[2] && !row[3] && row[4]) { // Has start time, no end time, has task name
      activeTasks.push({
        task: row[4],
        startTime: row[2],
        rowIndex: i + 1 // +1 for 1-based indexing in Sheets
      });
    }
  }

  if (activeTasks.length === 0) {
    ui.alert("⚠️ No active tasks found for today!\n\nAll tasks are either completed or not started yet.");
    return;
  }

  // 📋 Show active tasks for selection
  const activeTasksList = activeTasks.map((taskObj, i) => {
    const duration = calculateDuration(taskObj.startTime, endTime);
    return `${i + 1}. ${taskObj.task} (Started: ${taskObj.startTime}, Duration so far: ${duration})`;
  });

  const response = ui.prompt(
    `🏁 End Task - ${today}`,
    `Active Tasks:\n\n${activeTasksList.join("\n")}\n\nEnter the number of the task you want to END:`,
    ui.ButtonSet.OK_CANCEL
  );

  if (response.getSelectedButton() !== ui.Button.OK) {
    ui.alert("❌ Task ending cancelled.");
    return;
  }

  const choice = parseInt(response.getResponseText(), 10);
  if (isNaN(choice) || choice < 1 || choice > activeTasks.length) {
    ui.alert("❌ Invalid task number.");
    return;
  }

  const selectedTaskObj = activeTasks[choice - 1];

  // 💭 Get optional remark
  const remarkResponse = ui.prompt(
    "💭 Add Remark (Optional)",
    `Task: "${selectedTaskObj.task}"\nDuration: ${calculateDuration(selectedTaskObj.startTime, endTime)}\n\nAdd any remarks or notes about this task:`,
    ui.ButtonSet.OK_CANCEL
  );

  const remark = remarkResponse.getSelectedButton() === ui.Button.OK ? 
    remarkResponse.getResponseText().trim() : "";

  // ✅ Update the log entry
  const range = logSheet.getRange(selectedTaskObj.rowIndex, 4); // Column D (End Time)
  range.setValue(endTime);
  
  if (remark) {
    const remarkRange = logSheet.getRange(selectedTaskObj.rowIndex, 6); // Column F (Remarks)
    remarkRange.setValue(remark);
  }

  // 🎯 Calculate final duration
  const finalDuration = calculateDuration(selectedTaskObj.startTime, endTime);

  // 🎉 Success message
  const successMessage = `✅ Task Completed!\n\n📝 Task: "${selectedTaskObj.task}"\n⏰ Duration: ${finalDuration}\n🏁 Ended at: ${endTime}${remark ? `\n💭 Remark: ${remark}` : ""}`;
  ui.alert("🎉 Well Done!", successMessage);
  
  // 📊 Show daily summary
  showDailySummary(logSheet, today);
}

// =====================================
// 🛠️ HELPER FUNCTIONS
// =====================================

// ⏱️ Calculate duration between two times
function calculateDuration(startTime, endTime) {
  try {
    const start = parseTime(startTime);
    const end = parseTime(endTime);
    const diffMs = end - start;
    
    if (diffMs < 0) return "Invalid duration";
    
    const diffMins = Math.round(diffMs / (1000 * 60));
    const hours = Math.floor(diffMins / 60);
    const minutes = diffMins % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  } catch (e) {
    return "Invalid time format";
  }
}

// 🧮 Parse time string to Date object
function parseTime(timeStr) {
  const now = new Date();
  const parts = timeStr.match(/(\d+):(\d+)\s?(AM|PM)/i);
  
  if (!parts) throw new Error("Invalid time format");
  
  let hour = parseInt(parts[1]);
  const min = parseInt(parts[2]);
  const ampm = parts[3].toUpperCase();
  
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, min);
}

// ⚡ Add quick task function
function addQuickTask() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sourceSheet = ss.getSheetByName("What i need to do");
  
  if (!sourceSheet) {
    ui.alert("❌ 'What i need to do' sheet not found!");
    return;
  }

  const response = ui.prompt(
    "⚡ Quick Task Add",
    "Enter the task you want to add for today:",
    ui.ButtonSet.OK_CANCEL
  );

  if (response.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const taskName = response.getResponseText().trim();
  if (!taskName) {
    ui.alert("❌ Task name cannot be empty!");
    return;
  }

  const today = new Date();
  sourceSheet.appendRow([today, taskName, "Quick Add"]); // Assuming Date, Task, Priority columns
  
  ui.alert(`✅ Quick task added: "${taskName}"\n\nYou can now start this task!`);
  
  // Auto-start the newly added task
  const autoStart = ui.alert(
    "🚀 Auto Start?",
    "Would you like to start this task immediately?",
    ui.AlertType.YES_NO
  );
  
  if (autoStart === ui.Button.YES) {
    startTask();
  }
}

// 📊 Show quick stats
function showQuickStats(logSheet, today) {
  try {
    const logData = logSheet.getDataRange().getValues();
    const todayLogs = logData.filter(row => row[0] === today && row[2]); // Has start time
    
    const completedTasks = todayLogs.filter(row => row[3]).length; // Has end time
    const activeTasks = todayLogs.filter(row => !row[3]).length; // No end time
    
    let totalMinutes = 0;
    todayLogs.filter(row => row[3]).forEach(row => {
      const duration = calculateDuration(row[2], row[3]);
      const match = duration.match(/(\d+)h\s*(\d+)m|(\d+)m/);
      if (match) {
        const hours = match[1] ? parseInt(match[1]) : 0;
        const minutes = match[2] ? parseInt(match[2]) : (match[3] ? parseInt(match[3]) : 0);
        totalMinutes += (hours * 60) + minutes;
      }
    });
    
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    const totalTimeStr = totalHours > 0 ? `${totalHours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
    
    if (completedTasks > 0 || activeTasks > 0) {
      SpreadsheetApp.getUi().alert(
        "📊 Today's Progress",
        `✅ Completed: ${completedTasks} tasks\n🔥 Active: ${activeTasks} tasks\n⏱️ Total time: ${totalTimeStr}`
      );
    }
  } catch (e) {
    // Silently fail for stats - not critical
    console.log("Stats calculation failed:", e);
  }
}

// 📈 Show daily summary
function showDailySummary(logSheet, today) {
  try {
    const logData = logSheet.getDataRange().getValues();
    const todayLogs = logData.filter(row => row[0] === today && row[2] && row[3]); // Completed tasks only
    
    if (todayLogs.length === 0) return;
    
    let totalMinutes = 0;
    const taskSummary = todayLogs.map(row => {
      const duration = calculateDuration(row[2], row[3]);
      
      // Calculate minutes for total
      const match = duration.match(/(\d+)h\s*(\d+)m|(\d+)m/);
      if (match) {
        const hours = match[1] ? parseInt(match[1]) : 0;
        const minutes = match[2] ? parseInt(match[2]) : (match[3] ? parseInt(match[3]) : 0);
        totalMinutes += (hours * 60) + minutes;
      }
      
      return `• ${row[4]} (${duration})`;
    });
    
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    const totalTimeStr = totalHours > 0 ? `${totalHours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
    
    SpreadsheetApp.getUi().alert(
      "📈 Daily Summary",
      `🎉 Great work today!\n\n${taskSummary.join("\n")}\n\n⏱️ Total productive time: ${totalTimeStr}\n✅ Tasks completed: ${todayLogs.length}`
    );
  } catch (e) {
    console.log("Daily summary failed:", e);
  }
}

// =====================================
// 🎯 BONUS FUNCTIONS
// =====================================

// 📅 View today's schedule
function viewTodaySchedule() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sourceSheet = ss.getSheetByName("What i need to do");
  const logSheet = ss.getSheetByName("Actual Task Log");
  const ui = SpreadsheetApp.getUi();
  
  if (!sourceSheet || !logSheet) {
    ui.alert("❌ Required sheets not found!");
    return;
  }
  
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "MMM dd, yyyy");
  
  // Get planned tasks
  const sourceData = sourceSheet.getDataRange().getValues();
  const sourceHeader = sourceData[0];
  const dateColIndex = sourceHeader.indexOf("Date");
  const taskColIndex = sourceHeader.indexOf("Task");
  
  const plannedTasks = sourceData
    .filter((row, idx) => {
      if (idx === 0) return false;
      if (!row[dateColIndex]) return false;
      
      try {
        const rowDate = new Date(row[dateColIndex]);
        const formattedRowDate = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "MMM dd, yyyy");
        return formattedRowDate === today;
      } catch (e) {
        return false;
      }
    })
    .map(row => row[taskColIndex])
    .filter(task => task && task.toString().trim() !== "");
  
  // Get logged tasks
  const logData = logSheet.getDataRange().getValues();
  const loggedTasks = logData
    .filter(row => row[0] === today && row[4])
    .map(row => ({
      task: row[4],
      start: row[2],
      end: row[3],
      duration: row[2] && row[3] ? calculateDuration(row[2], row[3]) : "In Progress"
    }));
  
  let message = `📅 Today's Schedule - ${today}\n\n`;
  
  if (plannedTasks.length > 0) {
    message += `📋 PLANNED TASKS (${plannedTasks.length}):\n`;
    plannedTasks.forEach((task, i) => {
      message += `${i + 1}. ${task}\n`;
    });
    message += "\n";
  }
  
  if (loggedTasks.length > 0) {
    message += `⏱️ LOGGED ACTIVITIES (${loggedTasks.length}):\n`;
    loggedTasks.forEach((log, i) => {
      message += `${i + 1}. ${log.task} - ${log.duration}\n`;
    });
  } else {
    message += "⏱️ No activities logged yet today.\n";
  }
  
  ui.alert("📅 Schedule Overview", message);
}

// 🔄 Reset active tasks (emergency function)
function resetActiveTasks() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.alert(
    "⚠️ Reset Active Tasks",
    "This will mark ALL active tasks as ended at current time.\nThis action cannot be undone!\n\nAre you sure?",
    ui.AlertType.YES_NO
  );
  
  if (response !== ui.Button.YES) return;
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const logSheet = ss.getSheetByName("Actual Task Log");
  const now = new Date();
  const today = Utilities.formatDate(now, Session.getScriptTimeZone(), "MMM dd, yyyy");
  const currentTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "hh:mm a");
  
  const logData = logSheet.getDataRange().getValues();
  let resetCount = 0;
  
  for (let i = 0; i < logData.length; i++) {
    const row = logData[i];
    if (row[0] === today && row[2] && !row[3]) { // Active task
      logSheet.getRange(i + 1, 4).setValue(currentTime); // Set end time
      logSheet.getRange(i + 1, 6).setValue("Auto-ended by reset"); // Add remark
      resetCount++;
    }
  }
  
  ui.alert(`✅ Reset complete!\n\n${resetCount} active tasks have been marked as ended.`);
}