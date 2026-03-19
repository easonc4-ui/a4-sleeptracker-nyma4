Readme document for: 
Yiming Ning (YIMINGN3@UCI.EDU), Student ID: 63139379
Eason Chen (easonc4@uci.edu), Student ID: 20624963
1. How many assignment points do you believe you completed?

12/10
- 1/1 The ability to log overnight sleep
- 1/1 The ability to log sleepiness during the day
- 1/1 The ability to view these two categories of logged data
- 2/2 Using both a native device resource AND backing up logged data
- 2/2 Following good principles of mobile design
- 2/2 Creating a compelling app (Insights dashboard + edit/delete)
- 1/1 A readme and demo video which explains how these features were implemented and their design rationale

2. How long, in hours, did it take you to complete this assignment?

17 hours

3. What online resources did you consult when completing this assignment? (list specific URLs)

https://capacitorjs.com/docs/apis/local-notifications
https://ionicframework.com/docs/api/datetime
https://ionicframework.com/docs/api/modal
https://ionicframework.com/docs/api/segment

4. What classmates or other individuals did you consult as part of this assignment? What did you discuss?

None outside our pair.

5. Is there anything special we need to know in order to run your code?

No. Run with cd sleeptracker, then npm install, then ionic serve. For notifications, run on an Android emulator using the included Capacitor Android project.

Aim for no more than two sentences for each of the following questions.

6. Did you design your app with a particular type of user in mind? If so, whom?

Yes. The app is designed for students or busy people who want a quick way to track nightly sleep and daytime sleepiness.

7. Did you design your app specifically for iOS or Android, or both?

Both. We developed primarily using the Android emulator for notifications, but the UI uses platform-neutral Ionic components.

8. How can a person log overnight sleep in your app? Why did you choose to support logging overnight sleep in this way?

In the Log tab, the user selects bed time and wake time using date-time pickers and taps "Save Overnight". 
This matches how people naturally think of sleep as a start/end interval and enforces one overnight entry per day (based on bed date).

9. How can a person log sleepiness during the day in your app? Why did you choose to support logging sleepiness in this way?

In the Log tab, the user selects a Stanford Sleepiness Scale level (1-7) and a timestamp, then taps "Save Sleepiness". 
A simple dropdown for the 1-7 score makes logging fast and reduces input errors.

10. How can a person view the data they logged in your app? Why did you choose to support viewing logged data in this way?

In the History tab, the app shows separate lists for Overnight and Sleepiness logs sorted by most recent first. It also includes an Insights section summarizing the last 7 days (averages and trend) to help users quickly understand patterns.

11. Which feature did you choose: using a native device resource, backing up logged data, or both?

Both.

12. If you used a native device resource, what feature did you add? How does this feature change the app's experience for a user?

We added local notification reminders using Capacitor Local Notifications, 
including a demo 10-second reminder and a configurable daily reminder time. 
This helps users remember to log their daytime sleepiness and reduces missed entries.

13. If you backed up logged data, where does it back up to?

Logged data is persisted using browser localStorage (JSON) so it remains available after closing/restarting the app (including after Force Stop on Android).

14. How does your app implement or follow principles of good mobile design?

The UI uses a simple Log/History navigation, 
large touch-friendly controls, and clear labels. 
It also supports correcting mistakes by allowing editing and deleting individual entries directly from the History view.

Demo video timeline:
0:00–0:04  Show the main UI with Log and History tabs.
0:06–0:13  Log an overnight sleep entry by selecting bed time and wake time, then save.
0:15–0:19  Log a sleepiness entry (SSS level 4) and save.
0:20–0:27  Log another sleepiness entry (SSS level 7) and save.
0:27–0:35  Delete the sleepiness level 7 entry from History.
0:35–0:45  Edit the previously logged sleep entry (change bed/wake times) and save changes.
0:45–0:55  Open Reminder settings, show demo vs daily modes, select "Demo: remind in 10 seconds" and enable.
0:55–1:10  Wait for and display the notification on the emulator.
1:10–1:20  Open Android app settings for Sleep Tracker and force stop the app.
1:20–1:27  Reopen the app, go to History, and show the data is still present (persistence).
