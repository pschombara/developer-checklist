chrome.runtime.onInstalled.addListener(details => {
    if (chrome.runtime.OnInstalledReason.INSTALL === details.reason) {
        chrome.runtime.openOptionsPage()
    }
})
