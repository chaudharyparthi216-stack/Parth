function startTask() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sourceSheet = ss.getSheetByName("What i need to do");
  const logSheet = ss.getSheetByName("Actual Task Log");
  const ui = SpreadsheetApp.getUi();
  const now = new Date();
  const timeZone = "Asia/Kolkata"; // Explicitly set to IST
  const today = Utilities.formatDate(now, timeZone, "MMM dd, yyyy");
  const day = Utilities.formatDate(now, timeZone, "EEEE");
  const currentTime = Utilities.formatDate(now, timeZone, "HH:mm"); // 24-hour format in IST
  const startTime = Utilities.formatDate(now, timeZone, "hh:mm a"); // IST time

  // Validate sheets
  if (!sourceSheet || !logSheet) {
    ui.alert("❌ Sheet 'What i need to do' or 'Actual Task Log' not found.");
    return;
  }

  // Refresh sheet data
  SpreadsheetApp.flush();

  // Read tasks from 'What i need to do'
  const sourceData = sourceSheet.getDataRange().getValues();
  const sourceHeader = sourceData[0];
  const dateColIndex = sourceHeader.indexOf("Date");
  const taskColIndex = sourceHeader.indexOf("Task");
  const startTimeColIndex = sourceHeader.indexOf("Start Time");
  const endTimeColIndex = sourceHeader.indexOf("End Time");

  if (dateColIndex === -1 || taskColIndex === -1 || startTimeColIndex === -1 || endTimeColIndex === -1) {
    ui.alert("❌ 'Date', 'Task', 'Start Time', or 'End Time' column not found in 'What i need to do'.");
    return;
  }

  // Debug logging
  Logger.log("Today's date: " + today);
  Logger.log("Source data length: " + sourceData.length);

  // Filter tasks for today - Fixed logic
  const todayTasks = [];
  
  for (let i = 1; i < sourceData.length; i++) { // Start from row 1 (skip header)
    const row = sourceData[i];
    const dateValue = row[dateColIndex];
    const taskValue = row[taskColIndex];
    const startTimeValue = row[startTimeColIndex];
    const endTimeValue = row[endTimeColIndex];
    
    // Skip empty rows
    if (!dateValue || !taskValue) continue;
    
    // Convert date to string for comparison
    let formattedDate;
    if (dateValue instanceof Date) {
      formattedDate = Utilities.formatDate(dateValue, timeZone, "MMM dd, yyyy");
    } else if (typeof dateValue === 'string') {
      // Try to parse the string as a date
      try {
        const parsedDate = new Date(dateValue);
        formattedDate = Utilities.formatDate(parsedDate, timeZone, "MMM dd, yyyy");
      } catch (e) {
        formattedDate = dateValue; // Use as is if parsing fails
      }
    } else {
      continue; // Skip if date is not valid
    }
    
    Logger.log(`Row ${i}: Date="${formattedDate}", Task="${taskValue}"`);
    
    // Check if this row matches today's date
    if (formattedDate === today) {
      let startTime24 = null;
      let endTime24 = null;
      
      // Handle time parsing
      if (startTimeValue === "Full Day") {
        startTime24 = "00:00";
        endTime24 = "23:59";
      } else {
        startTime24 = parseTimeTo24Hour(startTimeValue);
        endTime24 = parseTimeTo24Hour(endTimeValue);
      }
      
      if (startTime24 && endTime24) {
        // Check for duplicates
        const existingTask = todayTasks.find(task => task.task === taskValue);
        if (!existingTask) {
          todayTasks.push({
            task: taskValue,
            start: startTime24,
            end: endTime24
          });
        }
      }
    }
  }

  Logger.log("Filtered tasks count: " + todayTasks.length);
  Logger.log("Filtered tasks: " + JSON.stringify(todayTasks));

  if (todayTasks.length === 0) {
    ui.alert(`⚠️ No tasks found for today (${today}) in 'What i need to do'. Please check date format or add tasks for ${today}.`);
    return;
  }

  // Fetch existing logs from 'Actual Task Log'
  const logData = logSheet.getDataRange().getValues();

  // Prepare display with time-based recommendations
  const taskDisplayList = todayTasks.map((task, i) => {
    const logs = logData.filter(row => row[0] === today && row[4] === task.task);
    let status = "";
    let recommendation = "";

    if (logs.length > 0) {
      const lastLog = logs[logs.length - 1];
      if (lastLog[2] && !lastLog[3]) status = " (In Progress)";
      else if (lastLog[2] && lastLog[3]) status = " (Completed)";
    }

    // Check if current time falls within task's time slot in IST
    if (currentTime >= task.start && currentTime < task.end && !status.includes("In Progress") && !status.includes("Completed")) {
      recommendation = " 🎯 Recommended (Current Time Match)";
    }

    return `${i + 1}. ${task.task}${status}${recommendation ? recommendation : ""} | Time: ${task.start.slice(0, 5)} - ${task.end.slice(0, 5)}`;
  });

  // Suggest the first recommended task if available
  let recommendedTaskIndex = -1;
  for (let i = 0; i < taskDisplayList.length; i++) {
    if (taskDisplayList[i].includes("🎯 Recommended")) {
      recommendedTaskIndex = i;
      break;
    }
  }

  // Show prompt with recommendation
  let promptText = `📋 Today's Tasks (${today}):\n\n${taskDisplayList.join("\n")}\n\n`;
  if (recommendedTaskIndex >= 0) {
    promptText += `🎯 We recommend starting task #${recommendedTaskIndex + 1} (${todayTasks[recommendedTaskIndex].task}) based on the current time (${currentTime.slice(0, 5)} IST).\n\nEnter the number of the task you want to START:`;
  } else {
    promptText += `Enter the number of the task you want to START:`;
  }

  const response = ui.prompt(promptText);

  if (response.getSelectedButton() !== ui.Button.OK) {
    ui.alert("❌ Task selection cancelled.");
    return;
  }

  const choice = parseInt(response.getResponseText(), 10);
  if (isNaN(choice) || choice < 1 || choice > todayTasks.length) {
    ui.alert("❌ Invalid task number.");
    return;
  }

  const selectedTask = todayTasks[choice - 1].task;

  // Check if task is already in progress
  const inProgress = logData.some(row => row[0] === today && row[4] === selectedTask && row[2] && !row[3]);
  if (inProgress) {
    ui.alert(`⚠️ Task "${selectedTask}" is already in progress. Please end it before starting again.`);
    return;
  }

  // Append to log sheet
  logSheet.appendRow([today, day, startTime, "", selectedTask, ""]);
  ui.alert(`✅ Task "${selectedTask}" started at ${startTime} IST`);
}

function endTask() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const logSheet = ss.getSheetByName("Actual Task Log");
  const ui = SpreadsheetApp.getUi();
  const now = new Date();
  const timeZone = "Asia/Kolkata"; // Explicitly set to IST
  const today = Utilities.formatDate(now, timeZone, "MMM dd, yyyy");
  const endTime = Utilities.formatDate(now, timeZone, "hh:mm a");

  // Validate sheet
  if (!logSheet) {
    ui.alert("❌ Sheet 'Actual Task Log' not found.");
    return;
  }

  // Fetch existing logs
  const logData = logSheet.getDataRange().getValues();
  const inProgressTasks = logData
    .map((row, idx) => ({ row: idx + 1, task: row[4], start: row[2], end: row[3], date: row[0] }))
    .filter(log => log.date === today && log.start && !log.end)
    .map((log, i) => `${i + 1}. ${log.task} | Start: ${log.start}`);

  if (inProgressTasks.length === 0) {
    ui.alert("⚠️ No tasks in progress for today.");
    return;
  }

  // Show prompt to select task to end
  const response = ui.prompt(`📋 In Progress Tasks (${today}):\n\n${inProgressTasks.join("\n")}\n\nEnter the number of the task you want to END:`);

  if (response.getSelectedButton() !== ui.Button.OK) {
    ui.alert("❌ Task selection cancelled.");
    return;
  }

  const choice = parseInt(response.getResponseText(), 10);
  if (isNaN(choice) || choice < 1 || choice > inProgressTasks.length) {
    ui.alert("❌ Invalid task number.");
    return;
  }

  // Fixed: Get the correct row index from filtered data
  const inProgressTasksData = logData
    .map((row, idx) => ({ row: idx + 1, task: row[4], start: row[2], end: row[3], date: row[0] }))
    .filter(log => log.date === today && log.start && !log.end);
  
  const selectedTaskData = inProgressTasksData[choice - 1];
  const rowIndex = selectedTaskData.row;

  // Prompt for remark
  const remarkResponse = ui.prompt(`Enter a remark for task "${selectedTaskData.task}":`);

  if (remarkResponse.getSelectedButton() !== ui.Button.OK) {
    ui.alert("❌ Remark entry cancelled.");
    return;
  }

  const remark = remarkResponse.getResponseText();

  // Calculate duration
  const start = parseTime(selectedTaskData.start);
  const end = now;
  const durMins = Math.round((end - start) / (1000 * 60));
  const hrs = Math.floor(durMins / 60);
  const mins = durMins % 60;
  const duration = `${hrs > 0 ? hrs + " hr " : ""}${mins} min`;

  // Update log sheet with end time, remark, and duration
  logSheet.getRange(rowIndex, 4).setValue(endTime); // End Time
  logSheet.getRange(rowIndex, 6).setValue(remark);  // Remark
  logSheet.getRange(rowIndex, 7).setValue(duration); // Duration (assuming column G)

  ui.alert(`✅ Task "${selectedTaskData.task}" ended at ${endTime} IST. Duration: ${duration}. Remark: ${remark}`);
}

// Helper: Convert 12-hour time (e.g., "11:30 AM") to 24-hour format (e.g., "11:30")
function parseTimeTo24Hour(timeStr) {
  if (typeof timeStr !== "string" || !timeStr) return null;
  const parts = timeStr.match(/(\d+):(\d+)\s?(AM|PM)/i);
  if (!parts) return null;
  let hour = parseInt(parts[1], 10);
  const min = parseInt(parts[2], 10);
  const ampm = parts[3].toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  return `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}

// Helper: Parse time like "10:15 AM" into Date object for duration calc
function parseTime(timeStr) {
  const now = new Date();
  const parts = timeStr.match(/(\d+):(\d+)\s?(AM|PM)/i);
  if (!parts) return now; // Default to current time if parsing fails
  let hour = parseInt(parts[1], 10);
  const min = parseInt(parts[2], 10);
  const ampm = parts[3].toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, min);
}

// Optional: Menu to trigger tasks
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Task Manager")
    .addItem("Start Task", "startTask")
    .addItem("End Task", "endTask")
    .addToUi();
}