# 🎯 Task Time Tracker - Google Apps Script

A comprehensive task time tracking system built for Google Sheets that helps you manage and monitor your daily productivity.

## 📋 Features

### ✨ Core Functions
- **🚀 Start Task** - Begin tracking time for planned tasks
- **🏁 End Task** - Complete tasks with optional remarks
- **⏱️ Duration Calculation** - Automatic time tracking with smart formatting
- **📊 Progress Stats** - Real-time productivity insights
- **💭 Task Remarks** - Add notes and observations for completed tasks

### 🎁 Bonus Features
- **⚡ Quick Task Add** - Add and start unplanned tasks instantly
- **📅 Schedule Overview** - View planned vs. logged activities
- **🔄 Active Task Management** - Prevent conflicts with already running tasks
- **📈 Daily Summary** - End-of-day productivity reports
- **🔄 Emergency Reset** - Reset all active tasks if needed

## 🛠️ Setup Instructions

### Step 1: Create Google Sheets Structure

Create a new Google Spreadsheet with these **two required sheets**:

#### Sheet 1: "What i need to do"
| Column A | Column B | Column C (Optional) |
|----------|----------|---------------------|
| **Date** | **Task** | **Priority** |
| Jan 15, 2024 | Complete project report | High |
| Jan 15, 2024 | Review emails | Medium |
| Jan 16, 2024 | Team meeting | High |

#### Sheet 2: "Actual Task Log"
| Column A | Column B | Column C | Column D | Column E | Column F |
|----------|----------|----------|----------|----------|----------|
| **Date** | **Day** | **Start Time** | **End Time** | **Task** | **Remarks** |
| (Auto-filled by script) |

### Step 2: Install the Script

1. Open your Google Spreadsheet
2. Go to **Extensions** → **Apps Script**
3. Delete any existing code in the editor
4. Copy and paste the entire `task_tracker.gs` script
5. Save the project (Ctrl+S or Cmd+S)
6. Name your project (e.g., "Task Time Tracker")

### Step 3: Set Permissions

1. Click **Run** → **startTask** (or any function)
2. Click **Review permissions**
3. Choose your Google account
4. Click **Advanced** → **Go to [Project Name] (unsafe)**
5. Click **Allow**

## 🎮 How to Use

### 🚀 Starting a Task

1. **Run the function**: In Apps Script editor, run `startTask()`
2. **Choose your task**: Select from today's planned tasks
3. **Confirm start**: The script captures start time automatically

**Special Commands:**
- Type `q` - Add a quick unplanned task
- Type `r` - Refresh the task list

### 🏁 Ending a Task

1. **Run the function**: In Apps Script editor, run `endTask()`
2. **Select active task**: Choose which running task to complete
3. **Add remarks** (optional): Note any observations or outcomes
4. **View summary**: See your daily productivity stats

### 🎯 Bonus Functions

#### 📅 View Today's Schedule
```javascript
viewTodaySchedule()
```
Shows planned tasks vs. actual logged activities

#### 🔄 Reset Active Tasks (Emergency)
```javascript
resetActiveTasks()
```
Marks all active tasks as ended (use if something goes wrong)

## 🎨 Script Features Explained

### 🔍 Smart Task Detection
- **Status Indicators**: Shows if tasks are active, completed, or pending
- **Duration Display**: Real-time calculation of time spent
- **Priority Support**: Optional priority column recognition
- **Duplicate Prevention**: Warns when starting already active tasks

### 📊 Productivity Insights
- **Quick Stats**: After starting tasks, see daily progress
- **Daily Summary**: After ending tasks, view complete day summary
- **Duration Formatting**: Smart display (e.g., "2h 30m" or "45m")
- **Task History**: Complete log of all activities

### 🛡️ Error Prevention
- **Sheet Validation**: Checks if required sheets exist
- **Column Verification**: Ensures proper sheet structure
- **Input Validation**: Prevents invalid task selections
- **Time Format Handling**: Robust time parsing and calculation

## 📱 Quick Reference

### Function List
| Function | Purpose | When to Use |
|----------|---------|-------------|
| `startTask()` | Begin time tracking | Start of any task |
| `endTask()` | Complete time tracking | End of any task |
| `addQuickTask()` | Add unplanned task | For unexpected work |
| `viewTodaySchedule()` | See day overview | Planning or review |
| `resetActiveTasks()` | Emergency reset | If something breaks |

### Expected Sheet Columns

**"What i need to do" Sheet:**
- Column A: `Date` (required)
- Column B: `Task` (required)  
- Column C: `Priority` (optional)

**"Actual Task Log" Sheet:**
- Column A: `Date` (auto-filled)
- Column B: `Day` (auto-filled)
- Column C: `Start Time` (auto-filled)
- Column D: `End Time` (auto-filled)
- Column E: `Task` (auto-filled)
- Column F: `Remarks` (user input)

## 🔧 Customization Options

### Time Zone Settings
The script uses your Google account's time zone automatically. No configuration needed!

### Date Format
Default: "MMM dd, yyyy" (e.g., "Jan 15, 2024")
To change, modify the date format strings in the script.

### Additional Columns
You can add more columns to your sheets. The script will ignore extra columns and focus on the required ones.

## ❓ Troubleshooting

### Common Issues

**"Sheet not found" error:**
- Ensure sheet names are exactly: "What i need to do" and "Actual Task Log"
- Check for extra spaces or typos in sheet names

**"Column not found" error:**
- Verify that your "What i need to do" sheet has "Date" and "Task" columns
- Check column headers for exact spelling and capitalization

**Time calculation errors:**
- Ensure time format is consistent (AM/PM format)
- Don't manually edit time entries in the log sheet

**No tasks showing:**
- Check that dates in "What i need to do" match today's date
- Verify date format matches the script's expectation

### Getting Help

1. **Check Console Logs**: In Apps Script, check View → Logs for error details
2. **Verify Permissions**: Make sure the script has access to your spreadsheet
3. **Test with Sample Data**: Add a simple task for today to test functionality

## 🎉 Tips for Best Results

1. **Plan Your Day**: Add tasks to "What i need to do" sheet the night before
2. **Use Priorities**: Add a Priority column to focus on important tasks
3. **Be Consistent**: Always use the script functions rather than manual entry
4. **Review Daily**: Use the daily summary to reflect on productivity
5. **Keep Remarks Brief**: Use the remarks field for key insights or outcomes

## 📈 Advanced Usage

### Productivity Analysis
- Export your "Actual Task Log" sheet to analyze patterns
- Use pivot tables to see time distribution across task types
- Track weekly/monthly productivity trends

### Team Usage
- Each team member can have their own copy of the spreadsheet
- Share summary reports for team productivity reviews
- Use consistent task naming for better analysis

---

**Happy tracking! 🎯📊✨**