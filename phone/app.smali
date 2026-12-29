# The Android app around Lantern, in the assembly language of Android's virtual machine (a part of what others call smali).
# tools/dex.js turns it into classes.dex, tools/apk.js packs it with the page; docs/phone.md tells what it does and why.
#
# One window with one web view, in the whole screen. The page comes from inside the app, at an address that nobody else can have
# (names under "localhost" belong to every device itself), and nothing else is ever loaded: Page answers each request itself.
# What a browser would do for the page, the app does: choose files, save files, the back button, links from other apps.
#
#   Main   the window, and all that is to be done in it         Page   what may be loaded, and what happens to the page
#   Ask    the page wants files                                 Mail   what the page says through its channel (host/app.js)

.class public final Lio/github/cla5hr/lantern/Main;
.super Landroid/app/Activity;
.implements Landroid/view/View$OnApplyWindowInsetsListener;

.field frame:Landroid/widget/FrameLayout;          # the whole window; its padding keeps the page clear of the camera and the keyboard
.field web:Landroid/webkit/WebView;                # null: there is none (not yet, or its process has died)
.field port:Landroid/webkit/WebMessagePort;        # the channel to the page that is there now
.field asked:Landroid/webkit/ValueCallback;        # the page waits for files
.field out:Ljava/io/OutputStream;                  # a file that the page is saving
.field home:Ljava/lang/String;                     # the address of the page: ours, with "?small" behind it if it died while somebody was looking
.field rest:Ljava/lang/String;                     # what comes after it at the next start: a link
.field front:Z                                     # somebody can see us
.field deaths:I                                    # how often the page died while somebody was looking
.field presses:I
.field last:J                                      # the back button: how often in a row, and when

.method public constructor <init>()V
    .locals 0
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V
    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 2
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V
    new-instance v0, Landroid/widget/FrameLayout;
    invoke-direct {v0, p0}, Landroid/widget/FrameLayout;-><init>(Landroid/content/Context;)V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->frame:Landroid/widget/FrameLayout;
    const v1, 0xff0d0b14
    invoke-virtual {v0, v1}, Landroid/view/View;->setBackgroundColor(I)V
    invoke-virtual {v0, p0}, Landroid/view/View;->setOnApplyWindowInsetsListener(Landroid/view/View$OnApplyWindowInsetsListener;)V
    invoke-virtual {p0, v0}, Landroid/app/Activity;->setContentView(Landroid/view/View;)V
    const-string v0, "https://lantern.localhost/"
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->home:Ljava/lang/String;
    # A window that the system makes again after a while brings its old link along: that one has been dealt with.
    const-string v0, ""
    if-nez p1, :old
    invoke-virtual {p0}, Landroid/app/Activity;->getIntent()Landroid/content/Intent;
    move-result-object v0
    invoke-static {v0}, Lio/github/cla5hr/lantern/Main;->link(Landroid/content/Intent;)Ljava/lang/String;
    move-result-object v0
    :old
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->rest:Ljava/lang/String;
    return-void
.end method

.method protected onStart()V
    .locals 1
    invoke-super {p0}, Landroid/app/Activity;->onStart()V
    const/4 v0, 0x1
    iput-boolean v0, p0, Lio/github/cla5hr/lantern/Main;->front:Z
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    if-nez v0, :there
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->begin()V
    return-void
    :there
    invoke-virtual {v0}, Landroid/webkit/WebView;->onResume()V
    return-void
.end method

# Out of sight the page is told so, and games stop. Its clocks go on: whoever copies an invitation into a chat must not lose the connection.
.method protected onStop()V
    .locals 1
    const/4 v0, 0x0
    iput-boolean v0, p0, Lio/github/cla5hr/lantern/Main;->front:Z
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    if-eqz v0, :none
    invoke-virtual {v0}, Landroid/webkit/WebView;->onPause()V
    :none
    invoke-super {p0}, Landroid/app/Activity;->onStop()V
    return-void
.end method

.method protected onDestroy()V
    .locals 2
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    if-eqz v0, :none
    const/4 v1, 0x0
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->left()V
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->frame:Landroid/widget/FrameLayout;
    invoke-virtual {v1}, Landroid/view/ViewGroup;->removeAllViews()V
    invoke-virtual {v0}, Landroid/webkit/WebView;->destroy()V
    :none
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V
    return-void
.end method

# ---- the page -------------------------------------------------------------------------------------------------------------

# A new web view with our page, and "rest" behind its address. After too many deaths only words; who comes back later gets another try.
.method begin()V
    .locals 5
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->frame:Landroid/widget/FrameLayout;
    invoke-virtual {v0}, Landroid/view/ViewGroup;->removeAllViews()V
    iget v1, p0, Lio/github/cla5hr/lantern/Main;->deaths:I
    const/4 v2, 0x4
    if-lt v1, v2, :go
    const-string v1, "Lantern has stopped several times. This device may not have enough memory for it. Close other apps, then start Lantern again."
    invoke-virtual {p0, v1}, Lio/github/cla5hr/lantern/Main;->say(Ljava/lang/String;)V
    const/4 v2, 0x0
    iput v2, p0, Lio/github/cla5hr/lantern/Main;->deaths:I
    return-void
    :go
    :try
    new-instance v1, Landroid/webkit/WebView;
    invoke-direct {v1, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :without
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    const v2, 0xff0d0b14
    invoke-virtual {v1, v2}, Landroid/webkit/WebView;->setBackgroundColor(I)V
    invoke-virtual {v0, v1}, Landroid/view/ViewGroup;->addView(Landroid/view/View;)V
    invoke-virtual {v1}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;
    move-result-object v2
    const/4 v3, 0x1
    invoke-virtual {v2, v3}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V
    invoke-virtual {v2, v3}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V
    const/4 v3, 0x0
    invoke-virtual {v2, v3}, Landroid/webkit/WebSettings;->setMediaPlaybackRequiresUserGesture(Z)V
    invoke-virtual {v2, v3}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V
    const/16 v3, 0x64
    invoke-virtual {v2, v3}, Landroid/webkit/WebSettings;->setTextZoom(I)V
    new-instance v2, Lio/github/cla5hr/lantern/Page;
    invoke-direct {v2, p0}, Lio/github/cla5hr/lantern/Page;-><init>(Lio/github/cla5hr/lantern/Main;)V
    invoke-virtual {v1, v2}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V
    new-instance v2, Lio/github/cla5hr/lantern/Ask;
    invoke-direct {v2, p0}, Lio/github/cla5hr/lantern/Ask;-><init>(Lio/github/cla5hr/lantern/Main;)V
    invoke-virtual {v1, v2}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V
    invoke-virtual {v1}, Landroid/view/View;->requestFocus()Z
    iget-object v2, p0, Lio/github/cla5hr/lantern/Main;->rest:Ljava/lang/String;
    const-string v3, ""
    iput-object v3, p0, Lio/github/cla5hr/lantern/Main;->rest:Ljava/lang/String;
    iget-object v3, p0, Lio/github/cla5hr/lantern/Main;->home:Ljava/lang/String;
    invoke-virtual {v3, v2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
    return-void
    :without
    move-exception v1
    const-string v1, "Lantern needs the app \u201cAndroid System WebView\u201d (or Chrome), which shows web pages inside of other apps. It is missing here, switched off, or just being renewed. Get it from the Play Store, then come back."
    invoke-virtual {p0, v1}, Lio/github/cla5hr/lantern/Main;->say(Ljava/lang/String;)V
    return-void
.end method

# Words instead of the page.
.method say(Ljava/lang/String;)V
    .locals 3
    new-instance v0, Landroid/widget/TextView;
    invoke-direct {v0, p0}, Landroid/widget/TextView;-><init>(Landroid/content/Context;)V
    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V
    const v1, 0xfff6c177
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setTextColor(I)V
    const/high16 v1, 0x41900000        # 18.0
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setTextSize(F)V
    const/16 v1, 0x11                  # in the middle
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setGravity(I)V
    const/16 v1, 0x40
    invoke-virtual {v0, v1, v1, v1, v1}, Landroid/widget/TextView;->setPadding(IIII)V
    iget-object v2, p0, Lio/github/cla5hr/lantern/Main;->frame:Landroid/widget/FrameLayout;
    invoke-virtual {v2, v0}, Landroid/view/ViewGroup;->addView(Landroid/view/View;)V
    return-void
.end method

# The page has gone, or is about to: its channel leads nowhere, and what it was saving stops.
.method left()V
    .locals 2
    const/4 v1, 0x0
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->out:Ljava/io/OutputStream;
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->out:Ljava/io/OutputStream;
    if-eqz v0, :none
    :try
    invoke-virtual {v0}, Ljava/io/OutputStream;->close()V
    :tried
    .catch Ljava/io/IOException; {:try .. :tried} :never
    :none
    return-void
    :never
    move-exception v0
    return-void
.end method

# The page is there: it gets one end of a new channel. The browser hands it over only if the page still has our address.
.method join()V
    .locals 6
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    if-eqz v0, :none
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    if-nez v1, :none
    invoke-virtual {v0}, Landroid/webkit/WebView;->createWebMessageChannel()[Landroid/webkit/WebMessagePort;
    move-result-object v1
    const/4 v2, 0x0
    aget-object v3, v1, v2
    iput-object v3, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    new-instance v4, Lio/github/cla5hr/lantern/Mail;
    invoke-direct {v4, p0, v3}, Lio/github/cla5hr/lantern/Mail;-><init>(Lio/github/cla5hr/lantern/Main;Landroid/webkit/WebMessagePort;)V
    invoke-virtual {v3, v4}, Landroid/webkit/WebMessagePort;->setWebMessageCallback(Landroid/webkit/WebMessagePort$WebMessageCallback;)V
    const/4 v3, 0x1
    aget-object v4, v1, v3
    new-array v3, v3, [Landroid/webkit/WebMessagePort;
    aput-object v4, v3, v2
    new-instance v4, Landroid/webkit/WebMessage;
    const-string v5, "lantern"
    invoke-direct {v4, v5, v3}, Landroid/webkit/WebMessage;-><init>(Ljava/lang/String;[Landroid/webkit/WebMessagePort;)V
    const-string v5, "https://lantern.localhost"
    invoke-static {v5}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;
    move-result-object v5
    invoke-virtual {v0, v4, v5}, Landroid/webkit/WebView;->postWebMessage(Landroid/webkit/WebMessage;Landroid/net/Uri;)V
    :none
    return-void
.end method

# The process of the page has died: of too much memory, or because the system wanted its memory back while nobody was looking.
# In sight a smaller Lantern starts at once, else one starts when somebody comes back (onStart). What was saved is still there.
.method died(Landroid/webkit/WebView;)V
    .locals 2
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->frame:Landroid/widget/FrameLayout;
    invoke-virtual {v1, p1}, Landroid/view/ViewGroup;->removeView(Landroid/view/View;)V
    invoke-virtual {p1}, Landroid/webkit/WebView;->destroy()V
    if-ne v0, p1, :done
    const/4 v0, 0x0
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->left()V
    const-string v0, "https://lantern.localhost/"
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->home:Ljava/lang/String;
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Main;->front:Z
    if-eqz v0, :done
    iget v0, p0, Lio/github/cla5hr/lantern/Main;->deaths:I
    add-int/lit8 v0, v0, 0x1
    iput v0, p0, Lio/github/cla5hr/lantern/Main;->deaths:I
    const-string v0, "https://lantern.localhost/?small"
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->home:Ljava/lang/String;
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->begin()V
    :done
    return-void
.end method

# ---- the window -----------------------------------------------------------------------------------------------------------

.method public onWindowFocusChanged(Z)V
    .locals 2
    invoke-super {p0, p1}, Landroid/app/Activity;->onWindowFocusChanged(Z)V
    if-eqz p1, :done
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v1, 0x1e
    if-lt v0, v1, :older
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->whole30()V
    return-void
    :older
    invoke-virtual {p0}, Landroid/app/Activity;->getWindow()Landroid/view/Window;
    move-result-object v0
    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;
    move-result-object v0
    const/16 v1, 0x1606                # no bars (2, 4), the page also where they were (0x200, 0x400), a swipe shows them for a moment (0x1000)
    invoke-virtual {v0, v1}, Landroid/view/View;->setSystemUiVisibility(I)V
    :done
    return-void
.end method

# The whole screen, from Android 11 on.
.method whole30()V
    .locals 2
    invoke-virtual {p0}, Landroid/app/Activity;->getWindow()Landroid/view/Window;
    move-result-object v0
    const/4 v1, 0x0
    invoke-virtual {v0, v1}, Landroid/view/Window;->setDecorFitsSystemWindows(Z)V
    invoke-virtual {v0}, Landroid/view/Window;->getInsetsController()Landroid/view/WindowInsetsController;
    move-result-object v0
    if-eqz v0, :none
    const/4 v1, 0x2                    # a swipe shows them for a moment
    invoke-interface {v0, v1}, Landroid/view/WindowInsetsController;->setSystemBarsBehavior(I)V
    invoke-static {}, Landroid/view/WindowInsets$Type;->systemBars()I
    move-result v1
    invoke-interface {v0, v1}, Landroid/view/WindowInsetsController;->hide(I)V
    :none
    return-void
.end method

# How much of each edge belongs to the camera, the bars or the keyboard.
.method public onApplyWindowInsets(Landroid/view/View;Landroid/view/WindowInsets;)Landroid/view/WindowInsets;
    .locals 4
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v1, 0x1e
    if-lt v0, v1, :older
    invoke-virtual {p0, p1, p2}, Lio/github/cla5hr/lantern/Main;->edges30(Landroid/view/View;Landroid/view/WindowInsets;)Landroid/view/WindowInsets;
    move-result-object v0
    return-object v0
    :older
    invoke-virtual {p2}, Landroid/view/WindowInsets;->getSystemWindowInsetLeft()I
    move-result v0
    invoke-virtual {p2}, Landroid/view/WindowInsets;->getSystemWindowInsetTop()I
    move-result v1
    invoke-virtual {p2}, Landroid/view/WindowInsets;->getSystemWindowInsetRight()I
    move-result v2
    invoke-virtual {p2}, Landroid/view/WindowInsets;->getSystemWindowInsetBottom()I
    move-result v3
    invoke-virtual {p1, v0, v1, v2, v3}, Landroid/view/View;->setPadding(IIII)V
    invoke-virtual {p2}, Landroid/view/WindowInsets;->consumeSystemWindowInsets()Landroid/view/WindowInsets;
    move-result-object v0
    return-object v0
.end method

.method edges30(Landroid/view/View;Landroid/view/WindowInsets;)Landroid/view/WindowInsets;
    .locals 4
    invoke-static {}, Landroid/view/WindowInsets$Type;->systemBars()I
    move-result v0
    invoke-static {}, Landroid/view/WindowInsets$Type;->displayCutout()I
    move-result v1
    or-int/2addr v0, v1
    invoke-static {}, Landroid/view/WindowInsets$Type;->ime()I
    move-result v1
    or-int/2addr v0, v1
    invoke-virtual {p2, v0}, Landroid/view/WindowInsets;->getInsets(I)Landroid/graphics/Insets;
    move-result-object v3
    iget v0, v3, Landroid/graphics/Insets;->left:I
    iget v1, v3, Landroid/graphics/Insets;->top:I
    iget v2, v3, Landroid/graphics/Insets;->right:I
    iget v3, v3, Landroid/graphics/Insets;->bottom:I
    invoke-virtual {p1, v0, v1, v2, v3}, Landroid/view/View;->setPadding(IIII)V
    sget-object v0, Landroid/view/WindowInsets;->CONSUMED:Landroid/view/WindowInsets;
    return-object v0
.end method

# The back button is the Escape key. Pressed a third time within a moment it leaves, and Lantern waits as it is.
.method public onBackPressed()V
    .locals 7
    invoke-static {}, Landroid/os/SystemClock;->elapsedRealtime()J
    move-result-wide v0
    iget-wide v2, p0, Lio/github/cla5hr/lantern/Main;->last:J
    iput-wide v0, p0, Lio/github/cla5hr/lantern/Main;->last:J
    sub-long v0, v0, v2
    const-wide/16 v2, 0x7d0
    cmp-long v4, v0, v2
    iget v5, p0, Lio/github/cla5hr/lantern/Main;->presses:I
    if-lez v4, :soon
    const/4 v5, 0x0
    :soon
    add-int/lit8 v5, v5, 0x1
    const/4 v6, 0x3
    if-ge v5, v6, :leave
    iput v5, p0, Lio/github/cla5hr/lantern/Main;->presses:I
    const/4 v6, 0x2
    if-ne v5, v6, :first
    const-string v6, "Press once more to leave Lantern"
    invoke-virtual {p0, v6}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    :first
    const-string v6, "back"
    invoke-virtual {p0, v6}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
    :leave
    const/4 v5, 0x0
    iput v5, p0, Lio/github/cla5hr/lantern/Main;->presses:I
    const/4 v5, 0x1
    invoke-virtual {p0, v5}, Landroid/app/Activity;->moveTaskToBack(Z)Z
    return-void
.end method

.method tell(Ljava/lang/String;)V
    .locals 1
    const/4 v0, 0x0
    invoke-static {p0, p1, v0}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;
    move-result-object v0
    invoke-virtual {v0}, Landroid/widget/Toast;->show()V
    return-void
.end method

# ---- links ----------------------------------------------------------------------------------------------------------------

.method protected onNewIntent(Landroid/content/Intent;)V
    .locals 3
    invoke-super {p0, p1}, Landroid/app/Activity;->onNewIntent(Landroid/content/Intent;)V
    invoke-static {p1}, Lio/github/cla5hr/lantern/Main;->link(Landroid/content/Intent;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v0}, Ljava/lang/String;->length()I
    move-result v1
    if-eqz v1, :done
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->web:Landroid/webkit/WebView;
    if-nez v1, :there
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->rest:Ljava/lang/String;
    :done
    return-void
    :there                             # behind the address that is there already, or the page would start anew
    iget-object v2, p0, Lio/github/cla5hr/lantern/Main;->home:Ljava/lang/String;
    invoke-virtual {v2, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v1, v0}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
    return-void
.end method

# What Lantern can use of a link or of a text that another app shares: from "#p=" on (a file), from "#m=" on (an invitation), or
# from "a=1" on (the answer to one). Only this goes behind our own address, and the page checks it like any stranger's.
.method static link(Landroid/content/Intent;)Ljava/lang/String;
    .locals 4
    const-string v3, ""
    if-eqz p0, :nothing
    :try
    invoke-virtual {p0}, Landroid/content/Intent;->getFlags()I
    move-result v0
    const/high16 v1, 0x100000          # called back from the list of apps: an old link
    and-int/2addr v0, v1
    if-nez v0, :nothing
    const-string v0, "android.intent.action.SEND"
    invoke-virtual {p0}, Landroid/content/Intent;->getAction()Ljava/lang/String;
    move-result-object v1
    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    if-eqz v0, :address
    const-string v0, "android.intent.extra.TEXT"
    invoke-virtual {p0, v0}, Landroid/content/Intent;->getStringExtra(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    goto :text
    :address
    invoke-virtual {p0}, Landroid/content/Intent;->getDataString()Ljava/lang/String;
    move-result-object v0
    :text
    if-eqz v0, :nothing
    invoke-virtual {v0}, Ljava/lang/String;->length()I
    move-result v1
    const v2, 0x30d40                  # 200000
    if-gt v1, v2, :nothing
    const-string v1, "#p="
    invoke-virtual {v0, v1}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I
    move-result v1
    if-gez v1, :found
    const-string v1, "#m="
    invoke-virtual {v0, v1}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I
    move-result v1
    if-gez v1, :found
    const-string v1, "a=1"
    invoke-virtual {v0, v1}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I
    move-result v1
    if-ltz v1, :nothing
    const-string v3, "#"
    :found
    invoke-virtual {v0, v1}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v3, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :damaged
    return-object v0
    :damaged
    move-exception v0
    :nothing
    const-string v0, ""
    return-object v0
.end method

# ---- files ----------------------------------------------------------------------------------------------------------------

# Another app has answered: 1 the files that the page may read, 2 the place where a file is to be saved.
.method protected onActivityResult(IILandroid/content/Intent;)V
    .locals 4
    invoke-super {p0, p1, p2, p3}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V
    const/4 v0, 0x0
    const/4 v1, -0x1
    if-ne p2, v1, :no
    move-object v0, p3
    :no
    const/4 v1, 0x1
    if-ne p1, v1, :save
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    if-eqz v1, :done
    const/4 v2, 0x0
    iput-object v2, p0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    invoke-static {v0}, Lio/github/cla5hr/lantern/Main;->chosen(Landroid/content/Intent;)[Landroid/net/Uri;
    move-result-object v0
    invoke-interface {v1, v0}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
    :done
    return-void
    :save
    const/4 v1, 0x2
    if-ne p1, v1, :done
    if-eqz v0, :refused
    invoke-virtual {v0}, Landroid/content/Intent;->getData()Landroid/net/Uri;
    move-result-object v0
    if-eqz v0, :refused
    invoke-virtual {p0}, Landroid/content/Context;->getContentResolver()Landroid/content/ContentResolver;
    move-result-object v1
    :try
    iget-object v2, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    if-nez v2, :open
    # We were stopped and started again in between: nobody waits for this file any more. A new one is still empty and goes away again;
    # one that was there before, and was to be written over, stays as it is.
    invoke-virtual {v1, v0}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;
    move-result-object v2
    if-eqz v2, :late
    invoke-virtual {v2}, Ljava/io/InputStream;->read()I
    move-result v3
    invoke-virtual {v2}, Ljava/io/InputStream;->close()V
    if-gez v3, :late
    invoke-static {v1, v0}, Landroid/provider/DocumentsContract;->deleteDocument(Landroid/content/ContentResolver;Landroid/net/Uri;)Z
    :late
    const-string v0, "Not saved: Lantern had to start again. Please save it once more"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    return-void
    :open
    invoke-static {v1, v0}, Lio/github/cla5hr/lantern/Main;->open(Landroid/content/ContentResolver;Landroid/net/Uri;)Ljava/io/OutputStream;
    move-result-object v0
    :tried
    .catch Ljava/lang/Exception; {:try .. :tried} :failed
    if-eqz v0, :refused
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->out:Ljava/io/OutputStream;
    const-string v0, "go"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
    :failed
    move-exception v0
    const-string v0, "The file could not be saved there"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    :refused
    const-string v0, "no"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
.end method

# A longer file that is there already is to be emptied first ("t"). Not everybody who keeps files knows this.
.method static open(Landroid/content/ContentResolver;Landroid/net/Uri;)Ljava/io/OutputStream;
    .locals 1
    :try
    const-string v0, "wt"
    invoke-virtual {p0, p1, v0}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;Ljava/lang/String;)Ljava/io/OutputStream;
    move-result-object v0
    :tried
    .catch Ljava/lang/Exception; {:try .. :tried} :plain
    return-object v0
    :plain
    move-exception v0
    const-string v0, "w"
    invoke-virtual {p0, p1, v0}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;Ljava/lang/String;)Ljava/io/OutputStream;
    move-result-object v0
    return-object v0
.end method

.method static chosen(Landroid/content/Intent;)[Landroid/net/Uri;
    .locals 5
    if-eqz p0, :nothing
    invoke-virtual {p0}, Landroid/content/Intent;->getClipData()Landroid/content/ClipData;
    move-result-object v0
    if-eqz v0, :one
    invoke-virtual {v0}, Landroid/content/ClipData;->getItemCount()I
    move-result v1
    new-array v2, v1, [Landroid/net/Uri;
    const/4 v3, 0x0
    :next
    if-ge v3, v1, :all
    invoke-virtual {v0, v3}, Landroid/content/ClipData;->getItemAt(I)Landroid/content/ClipData$Item;
    move-result-object v4
    invoke-virtual {v4}, Landroid/content/ClipData$Item;->getUri()Landroid/net/Uri;
    move-result-object v4
    if-eqz v4, :nothing                # not a file: the web view would fall over it
    aput-object v4, v2, v3
    add-int/lit8 v3, v3, 0x1
    goto :next
    :all
    return-object v2
    :one
    invoke-virtual {p0}, Landroid/content/Intent;->getData()Landroid/net/Uri;
    move-result-object v0
    if-eqz v0, :nothing
    const/4 v1, 0x1
    new-array v2, v1, [Landroid/net/Uri;
    const/4 v1, 0x0
    aput-object v0, v2, v1
    return-object v2
    :nothing
    const/4 v0, 0x0
    return-object v0
.end method

.method post(Ljava/lang/String;)V
    .locals 2
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    if-eqz v0, :none
    :try
    new-instance v1, Landroid/webkit/WebMessage;
    invoke-direct {v1, p1}, Landroid/webkit/WebMessage;-><init>(Ljava/lang/String;)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebMessagePort;->postMessage(Landroid/webkit/WebMessage;)V
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :closed
    :none
    return-void
    :closed
    move-exception v0
    return-void
.end method

# The page saves a file: "save:NAME", the user says where, then "data:BASE64" piece by piece, and "end",
# or "stop" if it can't read it any further. Answers: go, more, done, no.
.method got(Ljava/lang/String;)V
    .locals 5
    if-eqz p1, :done
    const/4 v4, 0x5
    :try
    const-string v0, "save:"
    invoke-virtual {p1, v0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :data
    new-instance v0, Landroid/content/Intent;
    const-string v1, "android.intent.action.CREATE_DOCUMENT"
    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
    const-string v1, "android.intent.category.OPENABLE"
    invoke-virtual {v0, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
    const-string v1, "application/octet-stream"
    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
    const-string v1, "android.intent.extra.TITLE"
    invoke-virtual {p1, v4}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;
    const/4 v1, 0x2
    invoke-virtual {p0, v0, v1}, Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
    return-void
    :data
    iget-object v2, p0, Lio/github/cla5hr/lantern/Main;->out:Ljava/io/OutputStream;
    if-eqz v2, :done
    const-string v0, "data:"
    invoke-virtual {p1, v0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :end
    invoke-virtual {p1, v4}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v0
    const/4 v1, 0x0
    invoke-static {v0, v1}, Landroid/util/Base64;->decode(Ljava/lang/String;I)[B
    move-result-object v0
    invoke-virtual {v2, v0}, Ljava/io/OutputStream;->write([B)V
    const-string v0, "more"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
    :end
    const-string v0, "end"
    invoke-virtual {v0, p1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    if-eqz v0, :broken
    invoke-virtual {v2}, Ljava/io/OutputStream;->close()V
    :tried
    .catch Ljava/lang/Exception; {:try .. :tried} :failed
    const/4 v0, 0x0
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->out:Ljava/io/OutputStream;
    const-string v0, "Saved"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    const-string v0, "done"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    :done
    return-void
    :failed
    move-exception v0
    :broken
    const-string v0, "The file could not be saved"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->left()V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    const-string v0, "no"
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
.end method


# ==== what may be loaded, and what happens to the page =====================================================================
.class final Lio/github/cla5hr/lantern/Page;
.super Landroid/webkit/WebViewClient;

.field final main:Lio/github/cla5hr/lantern/Main;

.method constructor <init>(Lio/github/cla5hr/lantern/Main;)V
    .locals 0
    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    return-void
.end method

# Every request ends here. Our address gets the page from inside the app, everything else gets nothing, so the page of a stranger
# can never stand in this window. (Tin Can's connections from browser to browser are not requests; they need the one permission we have.)
.method public shouldInterceptRequest(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Landroid/webkit/WebResourceResponse;
    .locals 8
    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;
    move-result-object v0
    invoke-virtual {v0}, Landroid/net/Uri;->getScheme()Ljava/lang/String;
    move-result-object v1
    const-string v2, "data"                       # what stands in the address itself, like our small icon
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v2
    if-nez v2, :inside
    const-string v2, "blob"
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v2
    if-nez v2, :inside
    new-instance v6, Ljava/util/HashMap;
    invoke-direct {v6}, Ljava/util/HashMap;-><init>()V
    const-string v2, "https"
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v2
    if-eqz v2, :nothing
    const-string v2, "lantern.localhost"
    invoke-virtual {v0}, Landroid/net/Uri;->getHost()Ljava/lang/String;
    move-result-object v1
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v2
    if-eqz v2, :nothing
    const-string v2, "/"
    invoke-virtual {v0}, Landroid/net/Uri;->getPath()Ljava/lang/String;
    move-result-object v1
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v2
    if-eqz v2, :nothing
    iget-object v0, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0}, Landroid/content/Context;->getAssets()Landroid/content/res/AssetManager;
    move-result-object v0
    const-string v1, "index.html"
    :try
    invoke-virtual {v0, v1}, Landroid/content/res/AssetManager;->open(Ljava/lang/String;)Ljava/io/InputStream;
    move-result-object v7
    :tried
    .catch Ljava/io/IOException; {:try .. :tried} :missing
    const-string v0, "Content-Security-Policy"
    const-string v1, "@POLICY@"
    invoke-virtual {v6, v0, v1}, Ljava/util/HashMap;->put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    const-string v0, "Cache-Control"
    const-string v1, "no-store"
    invoke-virtual {v6, v0, v1}, Ljava/util/HashMap;->put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    new-instance v0, Landroid/webkit/WebResourceResponse;
    const-string v1, "text/html"
    const-string v2, "utf-8"
    const/16 v3, 0xc8
    const-string v4, "OK"
    move-object v5, v6
    move-object v6, v7
    invoke-direct/range {v0 .. v6}, Landroid/webkit/WebResourceResponse;-><init>(Ljava/lang/String;Ljava/lang/String;ILjava/lang/String;Ljava/util/Map;Ljava/io/InputStream;)V
    return-object v0
    :missing
    move-exception v0
    :nothing
    const/4 v0, 0x0
    new-array v0, v0, [B
    new-instance v7, Ljava/io/ByteArrayInputStream;
    invoke-direct {v7, v0}, Ljava/io/ByteArrayInputStream;-><init>([B)V
    new-instance v0, Landroid/webkit/WebResourceResponse;
    const-string v1, "text/plain"
    const-string v2, "utf-8"
    const/16 v3, 0x194
    const-string v4, "Not here"
    move-object v5, v6
    move-object v6, v7
    invoke-direct/range {v0 .. v6}, Landroid/webkit/WebResourceResponse;-><init>(Ljava/lang/String;Ljava/lang/String;ILjava/lang/String;Ljava/util/Map;Ljava/io/InputStream;)V
    return-object v0
    :inside
    const/4 v0, 0x0
    return-object v0
.end method

# The page wants to go somewhere: elsewhere only after a click, and then in the real browser.
.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .locals 4
    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;
    move-result-object v0
    const-string v1, "lantern.localhost"
    invoke-virtual {v0}, Landroid/net/Uri;->getHost()Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :elsewhere
    const/4 v0, 0x0
    return v0
    :elsewhere
    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->hasGesture()Z
    move-result v1
    if-eqz v1, :no
    invoke-virtual {v0}, Landroid/net/Uri;->getScheme()Ljava/lang/String;
    move-result-object v2
    const-string v1, "https"
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-nez v1, :go
    const-string v1, "http"
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :no
    :go
    new-instance v1, Landroid/content/Intent;
    const-string v2, "android.intent.action.VIEW"
    invoke-direct {v1, v2, v0}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V
    iget-object v3, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    :try
    invoke-virtual {v3, v1}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :nobody
    :no
    const/4 v0, 0x1
    return v0
    :nobody
    move-exception v0
    goto :no
.end method

.method public onPageStarted(Landroid/webkit/WebView;Ljava/lang/String;Landroid/graphics/Bitmap;)V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Main;->left()V
    return-void
.end method

.method public onPageFinished(Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Main;->join()V
    return-void
.end method

.method public onRenderProcessGone(Landroid/webkit/WebView;Landroid/webkit/RenderProcessGoneDetail;)Z
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Page;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0, p1}, Lio/github/cla5hr/lantern/Main;->died(Landroid/webkit/WebView;)V
    const/4 v0, 0x1
    return v0
.end method


# ==== the page wants files =================================================================================================
.class final Lio/github/cla5hr/lantern/Ask;
.super Landroid/webkit/WebChromeClient;

.field final main:Lio/github/cla5hr/lantern/Main;

.method constructor <init>(Lio/github/cla5hr/lantern/Main;)V
    .locals 0
    invoke-direct {p0}, Landroid/webkit/WebChromeClient;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Ask;->main:Lio/github/cla5hr/lantern/Main;
    return-void
.end method

.method public onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z
    .locals 5
    iget-object v0, p0, Lio/github/cla5hr/lantern/Ask;->main:Lio/github/cla5hr/lantern/Main;
    iget-object v1, v0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    const/4 v4, 0x0
    if-eqz v1, :first
    invoke-interface {v1, v4}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V        # an older question ends without an answer
    :first
    iput-object p2, v0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    new-instance v1, Landroid/content/Intent;
    const-string v2, "android.intent.action.GET_CONTENT"
    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
    const-string v2, "android.intent.category.OPENABLE"
    invoke-virtual {v1, v2}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
    const-string v2, "*/*"
    invoke-virtual {v1, v2}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
    const/4 v3, 0x1
    invoke-virtual {p3}, Landroid/webkit/WebChromeClient$FileChooserParams;->getMode()I
    move-result v2
    if-eqz v2, :one
    const-string v2, "android.intent.extra.ALLOW_MULTIPLE"
    invoke-virtual {v1, v2, v3}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Z)Landroid/content/Intent;
    :one
    :try
    invoke-virtual {v0, v1, v3}, Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :nobody
    return v3
    :nobody
    move-exception v1
    iput-object v4, v0, Lio/github/cla5hr/lantern/Main;->asked:Landroid/webkit/ValueCallback;
    const/4 v3, 0x0
    return v3
.end method


# ==== what the page says ===================================================================================================
.class final Lio/github/cla5hr/lantern/Mail;
.super Landroid/webkit/WebMessagePort$WebMessageCallback;

.field final main:Lio/github/cla5hr/lantern/Main;
.field final port:Landroid/webkit/WebMessagePort;

.method constructor <init>(Lio/github/cla5hr/lantern/Main;Landroid/webkit/WebMessagePort;)V
    .locals 0
    invoke-direct {p0}, Landroid/webkit/WebMessagePort$WebMessageCallback;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Mail;->main:Lio/github/cla5hr/lantern/Main;
    iput-object p2, p0, Lio/github/cla5hr/lantern/Mail;->port:Landroid/webkit/WebMessagePort;
    return-void
.end method

# Only the page that is there now is listened to.
.method public onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V
    .locals 3
    iget-object v0, p0, Lio/github/cla5hr/lantern/Mail;->main:Lio/github/cla5hr/lantern/Main;
    iget-object v1, v0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    iget-object v2, p0, Lio/github/cla5hr/lantern/Mail;->port:Landroid/webkit/WebMessagePort;
    if-ne v1, v2, :old
    invoke-virtual {p2}, Landroid/webkit/WebMessage;->getData()Ljava/lang/String;
    move-result-object v1
    invoke-virtual {v0, v1}, Lio/github/cla5hr/lantern/Main;->got(Ljava/lang/String;)V
    :old
    return-void
.end method
