# The Android app around Lantern, in the assembly language of Android's virtual machine (a part of what others call smali).
# tools/dex.js turns it into classes.dex, tools/apk.js packs it with the page; docs/phone.md tells what it does and why.
#
# One window with one web view, in the whole screen. The page comes from inside the app, at an address that nobody else can have
# (names under "localhost" belong to every device itself), and nothing else is ever loaded: Page answers each request itself.
# What a browser would do for the page, the app does: choose files, save files, the back button, links from other apps, the microphone.
# And it does what no browser does for a page: it opens lines to web servers for Moth, as bytes, and only when somebody goes to an address.
#
#   Main   the window, and all that is to be done in it         Page   what may be loaded, and what happens to the page
#   Ask    the page wants files, or to listen                   Mail   what the page says through its channel (host/app.js)
#   Back33 the back gesture of newer Androids
#   Net, Line, Pen, Word, Watch, Broom, Addresses               the internet: see there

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
.field net:Lio/github/cla5hr/lantern/Net;            # the lines of the page that is there now
.field threads:I                                   # how many of them, or of pages before it, still have a thread
.field talk:Landroid/webkit/PermissionRequest;     # the page wants to listen, and Android asks the user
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
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v1, 0x21
    if-lt v0, v1, :older
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->back33()V
    :older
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
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->net:Lio/github/cla5hr/lantern/Net;
    if-eqz v0, :none
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Net;->wake()V
    :none
    return-void
.end method

# Out of sight the page is told so, and games stop. Its clocks go on: whoever copies an invitation into a chat must not lose the connection.
# So do its lines, as long as Android lets them; most Androids cut them off sooner or later, and then they end like any other (Net, wake).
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

# The page has gone, or is about to: its channel leads nowhere, its lines end, and what it was saving stops.
.method left()V
    .locals 2
    const/4 v1, 0x0
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->net:Lio/github/cla5hr/lantern/Net;
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->net:Lio/github/cla5hr/lantern/Net;
    if-eqz v0, :quiet
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Net;->end()V
    :quiet
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->drop()V
    return-void
.end method

# Half a file is let go.
.method drop()V
    .locals 2
    const/4 v1, 0x0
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
    new-instance v4, Lio/github/cla5hr/lantern/Net;
    invoke-direct {v4, p0}, Lio/github/cla5hr/lantern/Net;-><init>(Lio/github/cla5hr/lantern/Main;)V
    iput-object v4, p0, Lio/github/cla5hr/lantern/Main;->net:Lio/github/cla5hr/lantern/Net;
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

# The back button, or the gesture that stands for it. Androids from 13 on have a new way to tell an app about it. An app made for Android 16 is told
# only in this way there, any other only in the old one, so both lead to the same place, and never both at once.
.method public onBackPressed()V
    .locals 0
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->back()V
    return-void
.end method

.method back33()V
    .locals 3
    invoke-virtual {p0}, Landroid/app/Activity;->getOnBackInvokedDispatcher()Landroid/window/OnBackInvokedDispatcher;
    move-result-object v0
    new-instance v1, Lio/github/cla5hr/lantern/Back33;
    invoke-direct {v1, p0}, Lio/github/cla5hr/lantern/Back33;-><init>(Lio/github/cla5hr/lantern/Main;)V
    const/4 v2, 0x0                    # the usual rank: the keyboard's own comes before it, so the first one closes the keyboard
    invoke-interface {v0, v2, v1}, Landroid/window/OnBackInvokedDispatcher;->registerOnBackInvokedCallback(ILandroid/window/OnBackInvokedCallback;)V
    return-void
.end method

# It is the Escape key. Pressed a third time within a moment it leaves, and Lantern waits as it is.
.method back()V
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

# ---- the microphone -------------------------------------------------------------------------------------------------------

# Our page wants to listen (Ask has looked at who asks, and for what). The first time Android asks the user, and that is the only question:
# a page that asks again while it stands there takes the place of the first.
.method listen(Landroid/webkit/PermissionRequest;)V
    .locals 3
    const-string v0, "android.permission.RECORD_AUDIO"
    invoke-virtual {p0, v0}, Landroid/content/Context;->checkSelfPermission(Ljava/lang/String;)I
    move-result v1
    if-nez v1, :ask
    invoke-static {p1}, Lio/github/cla5hr/lantern/Main;->allow(Landroid/webkit/PermissionRequest;)V
    return-void
    :ask
    iget-object v1, p0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    iput-object p1, p0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    if-eqz v1, :first
    invoke-virtual {v1}, Landroid/webkit/PermissionRequest;->deny()V
    return-void
    :first
    const/4 v1, 0x1
    new-array v1, v1, [Ljava/lang/String;
    const/4 v2, 0x0
    aput-object v0, v1, v2
    const/4 v2, 0x3
    invoke-virtual {p0, v1, v2}, Landroid/app/Activity;->requestPermissions([Ljava/lang/String;I)V
    return-void
.end method

.method static allow(Landroid/webkit/PermissionRequest;)V
    .locals 3
    const/4 v0, 0x1
    new-array v0, v0, [Ljava/lang/String;
    const/4 v1, 0x0
    const-string v2, "android.webkit.resource.AUDIO_CAPTURE"
    aput-object v2, v0, v1
    invoke-virtual {p0, v0}, Landroid/webkit/PermissionRequest;->grant([Ljava/lang/String;)V
    return-void
.end method

.method public onRequestPermissionsResult(I[Ljava/lang/String;[I)V
    .locals 3
    invoke-super {p0, p1, p2, p3}, Landroid/app/Activity;->onRequestPermissionsResult(I[Ljava/lang/String;[I)V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    const/4 v1, 0x3
    if-ne p1, v1, :done
    if-eqz v0, :done                   # nobody waits any more
    const/4 v1, 0x0
    iput-object v1, p0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    array-length v1, p3
    if-eqz v1, :no                     # the question went away without an answer
    const/4 v1, 0x0
    aget v2, p3, v1
    if-nez v2, :refused
    invoke-static {v0}, Lio/github/cla5hr/lantern/Main;->allow(Landroid/webkit/PermissionRequest;)V
    return-void
    :refused                           # after the second time Android does not even ask any more
    const-string v2, "Lantern may not use the microphone. To change that: the phone\u2019s settings, Apps, Lantern, Permissions"
    invoke-virtual {p0, v2}, Lio/github/cla5hr/lantern/Main;->tell(Ljava/lang/String;)V
    :no
    invoke-virtual {v0}, Landroid/webkit/PermissionRequest;->deny()V
    :done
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
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Main;->drop()V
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

# The page wants to use something of the phone. Only the microphone, alone, and only for our own page; never the camera. Everything else is refused.
.method public onPermissionRequest(Landroid/webkit/PermissionRequest;)V
    .locals 4
    invoke-virtual {p1}, Landroid/webkit/PermissionRequest;->getOrigin()Landroid/net/Uri;
    move-result-object v0
    const-string v1, "https"
    invoke-virtual {v0}, Landroid/net/Uri;->getScheme()Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :no
    const-string v1, "lantern.localhost"
    invoke-virtual {v0}, Landroid/net/Uri;->getHost()Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :no
    invoke-virtual {p1}, Landroid/webkit/PermissionRequest;->getResources()[Ljava/lang/String;
    move-result-object v0
    array-length v1, v0
    const/4 v2, 0x1
    if-ne v1, v2, :no
    const/4 v1, 0x0
    aget-object v1, v0, v1
    const-string v2, "android.webkit.resource.AUDIO_CAPTURE"
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :no
    iget-object v3, p0, Lio/github/cla5hr/lantern/Ask;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v3, p1}, Lio/github/cla5hr/lantern/Main;->listen(Landroid/webkit/PermissionRequest;)V
    return-void
    :no
    invoke-virtual {p1}, Landroid/webkit/PermissionRequest;->deny()V
    return-void
.end method

# It doesn't want to any more. The question to the user may still stand there; its answer then counts for the next time.
.method public onPermissionRequestCanceled(Landroid/webkit/PermissionRequest;)V
    .locals 2
    iget-object v0, p0, Lio/github/cla5hr/lantern/Ask;->main:Lio/github/cla5hr/lantern/Main;
    iget-object v1, v0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    if-ne v1, p1, :other
    const/4 v1, 0x0
    iput-object v1, v0, Lio/github/cla5hr/lantern/Main;->talk:Landroid/webkit/PermissionRequest;
    :other
    return-void
.end method


# ==== the back gesture =====================================================================================================
.class final Lio/github/cla5hr/lantern/Back33;
.super Ljava/lang/Object;
.implements Landroid/window/OnBackInvokedCallback;

.field final main:Lio/github/cla5hr/lantern/Main;

.method constructor <init>(Lio/github/cla5hr/lantern/Main;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Back33;->main:Lio/github/cla5hr/lantern/Main;
    return-void
.end method

.method public onBackInvoked()V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Back33;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Main;->back()V
    return-void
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

# Only the page that is there now is listened to. "#" begins what is said about lines to the internet.
.method public onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V
    .locals 4
    iget-object v0, p0, Lio/github/cla5hr/lantern/Mail;->main:Lio/github/cla5hr/lantern/Main;
    iget-object v1, v0, Lio/github/cla5hr/lantern/Main;->port:Landroid/webkit/WebMessagePort;
    iget-object v2, p0, Lio/github/cla5hr/lantern/Mail;->port:Landroid/webkit/WebMessagePort;
    if-ne v1, v2, :old
    invoke-virtual {p2}, Landroid/webkit/WebMessage;->getData()Ljava/lang/String;
    move-result-object v1
    if-eqz v1, :old
    const-string v2, "#"
    invoke-virtual {v1, v2}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z
    move-result v2
    if-eqz v2, :file
    iget-object v3, v0, Lio/github/cla5hr/lantern/Main;->net:Lio/github/cla5hr/lantern/Net;
    invoke-virtual {v3, v1}, Lio/github/cla5hr/lantern/Net;->got(Ljava/lang/String;)V
    return-void
    :file
    invoke-virtual {v0, v1}, Lio/github/cla5hr/lantern/Main;->got(Ljava/lang/String;)V
    :old
    return-void
.end method


# ==== the internet =========================================================================================================
# What the helper in relay/relay.js does for a page on a computer, the app does for its own page: it opens lines to web servers and
# carries their bytes. The rules are the same ones, and each is checked here, not in the page:
#   * Names are looked up here. A line goes only to a public address (Addresses), to the very one that was checked, and only to ports 80 and 443.
#     Never to this phone, to the network it is in, or to the inner network of a mobile operator.
#   * Android does TLS, at least 1.2, with every check of the certificate and of the name in it.
#   * How many lines, how much on them and how long they may be silent is limited. Nothing is kept or written down.
#   * Nothing is asked from the internet before the page asks for a line, and it does that when the user goes to an address.
#
# The page's side is host/app.js. Over the channel go texts that begin with "#", two letters for the line, and one for what it is:
#   page: o  open: "s" (with TLS) or "p", the port, a blank, the name        app: k  it is open        n  it is not, and why
#         d  bytes, each as the letter with its number (0 to 255)                 d  bytes             +  so many bytes are written
#         +  so many bytes are used up: as many more may come                     e  it is over
#         c  close it
#         ?  all 256 letters once, before the first line                         ?  the same back, if the channel leaves them as they are
# The letters of such texts are single bytes nearly all the way, and Android turns them into bytes and back in one piece, so this is faster than
# any packing into fewer kinds of letters.
#
# Three threads have to do with a line. The window's: it alone knows the lines (Net) and speaks with the page, and it never waits. Line: looks up,
# connects, then reads. Pen: writes. The last two reach the window only through Word, one after the other in the order they were said.
.class final Lio/github/cla5hr/lantern/Net;
.super Ljava/lang/Object;

.field final main:Lio/github/cla5hr/lantern/Main;
.field final lines:Ljava/util/HashMap;             # two letters: the line
.field final clock:Landroid/os/Handler;            # to the window's thread
.field final times:[J                              # when the last 900 were opened, in a ring
.field count:I

.method constructor <init>(Lio/github/cla5hr/lantern/Main;)V
    .locals 2
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Net;->main:Lio/github/cla5hr/lantern/Main;
    new-instance v0, Ljava/util/HashMap;
    invoke-direct {v0}, Ljava/util/HashMap;-><init>()V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    new-instance v0, Landroid/os/Handler;
    invoke-static {}, Landroid/os/Looper;->getMainLooper()Landroid/os/Looper;
    move-result-object v1
    invoke-direct {v0, v1}, Landroid/os/Handler;-><init>(Landroid/os/Looper;)V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Net;->clock:Landroid/os/Handler;
    const/16 v0, 0x384
    new-array v0, v0, [J
    iput-object v0, p0, Lio/github/cla5hr/lantern/Net;->times:[J
    return-void
.end method

# The page says something.
.method got(Ljava/lang/String;)V
    .locals 6
    invoke-virtual {p1}, Ljava/lang/String;->length()I
    move-result v0
    const/4 v1, 0x4
    if-lt v0, v1, :done
    const/4 v2, 0x1
    const/4 v3, 0x3
    invoke-virtual {p1, v2, v3}, Ljava/lang/String;->substring(II)Ljava/lang/String;
    move-result-object v2
    invoke-virtual {p1, v3}, Ljava/lang/String;->charAt(I)C
    move-result v3
    iget-object v4, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v4, v2}, Ljava/util/HashMap;->get(Ljava/lang/Object;)Ljava/lang/Object;
    move-result-object v4
    check-cast v4, Lio/github/cla5hr/lantern/Line;
    if-nez v4, :there
    const/16 v5, 0x6f                  # o
    if-ne v3, v5, :letters
    invoke-virtual {p1, v1}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v3
    invoke-virtual {p0, v2, v3}, Lio/github/cla5hr/lantern/Net;->open(Ljava/lang/String;Ljava/lang/String;)V
    return-void
    :letters
    const/16 v5, 0x3f                  # ?
    if-ne v3, v5, :done                # a word for a line that is over already: it crossed with ours
    sget-object v1, Ljava/nio/charset/StandardCharsets;->ISO_8859_1:Ljava/nio/charset/Charset;
    invoke-virtual {p1, v1}, Ljava/lang/String;->getBytes(Ljava/nio/charset/Charset;)[B
    move-result-object v1
    const/4 v3, 0x0
    new-instance v2, Ljava/lang/String;
    invoke-direct {v2, v1, v3, v3, v0}, Ljava/lang/String;-><init>([BIII)V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Net;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v0, v2}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    :done
    return-void
    :there
    const/16 v5, 0x64                  # d
    if-ne v3, v5, :more
    sub-int v0, v0, v1
    invoke-virtual {v4, p1, v0}, Lio/github/cla5hr/lantern/Line;->give(Ljava/lang/String;I)Z
    move-result v0
    if-nez v0, :done
    goto :end
    :more
    const/16 v5, 0x2b                  # +
    if-ne v3, v5, :end
    :try
    invoke-virtual {p1, v1}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v0
    invoke-static {v0}, Ljava/lang/Integer;->parseInt(Ljava/lang/String;)I
    move-result v0
    :tried
    .catch Ljava/lang/RuntimeException; {:try .. :tried} :nonsense
    if-lez v0, :end
    invoke-virtual {v4, v0}, Lio/github/cla5hr/lantern/Line;->used(I)V
    return-void
    :nonsense
    move-exception v0
    :end                               # c, or something that makes no sense
    invoke-virtual {p0, v4}, Lio/github/cla5hr/lantern/Net;->shut(Lio/github/cla5hr/lantern/Line;)V
    return-void
.end method

# A line ends from this side: the page hears of it, its threads stop, and what is on its way for the page is not said any more.
.method shut(Lio/github/cla5hr/lantern/Line;)V
    .locals 2
    const-string v0, "e"
    invoke-virtual {p0, p1, v0}, Lio/github/cla5hr/lantern/Net;->bye(Lio/github/cla5hr/lantern/Line;Ljava/lang/String;)V
    return-void
.end method

.method bye(Lio/github/cla5hr/lantern/Line;Ljava/lang/String;)V
    .locals 2
    iget-object v0, p1, Lio/github/cla5hr/lantern/Line;->key:Ljava/lang/String;
    invoke-virtual {p0, v0, p2}, Lio/github/cla5hr/lantern/Net;->answer(Ljava/lang/String;Ljava/lang/String;)V
    iget-object v1, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v1, v0}, Ljava/util/HashMap;->remove(Ljava/lang/Object;)Ljava/lang/Object;
    invoke-virtual {p1}, Lio/github/cla5hr/lantern/Line;->stop()V
    return-void
.end method

.method answer(Ljava/lang/String;Ljava/lang/String;)V
    .locals 2
    const-string v0, "#"
    invoke-virtual {v0, p1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v0, p2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    iget-object v1, p0, Lio/github/cla5hr/lantern/Net;->main:Lio/github/cla5hr/lantern/Main;
    invoke-virtual {v1, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
    return-void
.end method

# A new line: "s443 example.org". What can be said without asking anybody is said at once.
.method open(Ljava/lang/String;Ljava/lang/String;)V
    .locals 9
    const-string v8, "That makes no sense."
    const/16 v0, 0x20
    invoke-virtual {p2, v0}, Ljava/lang/String;->indexOf(I)I
    move-result v0
    if-lez v0, :no
    const/4 v1, 0x1
    invoke-virtual {p2, v1, v0}, Ljava/lang/String;->substring(II)Ljava/lang/String;
    move-result-object v7              # the port
    add-int/2addr v0, v1
    invoke-virtual {p2, v0}, Ljava/lang/String;->substring(I)Ljava/lang/String;
    move-result-object v3              # the name
    const-string v8, "Too many lines at once. Try again in a moment."
    iget-object v0, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v0}, Ljava/util/HashMap;->size()I
    move-result v0
    const/16 v1, 0x18
    if-ge v0, v1, :no
    # A thread that still looks up a name for a page that has gone can't be called back: these are counted, too.
    iget-object v6, p0, Lio/github/cla5hr/lantern/Net;->main:Lio/github/cla5hr/lantern/Main;
    iget v0, v6, Lio/github/cla5hr/lantern/Main;->threads:I
    const/16 v1, 0x40
    if-ge v0, v1, :no
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Net;->often()Z
    move-result v0
    if-nez v0, :no
    invoke-static {v3}, Lio/github/cla5hr/lantern/Addresses;->wrong(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v8
    if-nez v8, :no
    const/16 v5, 0x50
    const-string v0, "80"
    invoke-virtual {v0, v7}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    if-nez v0, :port
    const/16 v5, 0x1bb
    const-string v0, "443"
    invoke-virtual {v0, v7}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    if-nez v0, :port
    const-string v8, "Only the usual web ports are allowed."
    goto :no
    :port
    const-string v0, "s"
    invoke-virtual {p2, v0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z
    move-result v4
    new-instance v0, Lio/github/cla5hr/lantern/Line;
    move-object v1, p0
    move-object v2, p1
    invoke-direct/range {v0 .. v5}, Lio/github/cla5hr/lantern/Line;-><init>(Lio/github/cla5hr/lantern/Net;Ljava/lang/String;Ljava/lang/String;ZI)V
    const-string v8, "This phone has no room for another line."
    :try
    new-instance v1, Ljava/lang/Thread;
    invoke-direct {v1, v0}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V
    invoke-virtual {v1}, Ljava/lang/Thread;->start()V
    :tried
    .catch Ljava/lang/Throwable; {:try .. :tried} :full
    iget v1, v6, Lio/github/cla5hr/lantern/Main;->threads:I
    add-int/lit8 v1, v1, 0x1
    iput v1, v6, Lio/github/cla5hr/lantern/Main;->threads:I
    iget-object v1, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v1, p1, v0}, Ljava/util/HashMap;->put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    new-instance v1, Lio/github/cla5hr/lantern/Watch;
    invoke-direct {v1, v0}, Lio/github/cla5hr/lantern/Watch;-><init>(Lio/github/cla5hr/lantern/Line;)V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Net;->clock:Landroid/os/Handler;
    const-wide/16 v2, 0x7530           # half a minute for everything until it is open
    invoke-virtual {v0, v1, v2, v3}, Landroid/os/Handler;->postDelayed(Ljava/lang/Runnable;J)Z
    return-void
    :full
    move-exception v0
    :no
    const-string v0, "n"
    invoke-virtual {v0, v8}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {p0, p1, v0}, Lio/github/cla5hr/lantern/Net;->answer(Ljava/lang/String;Ljava/lang/String;)V
    return-void
.end method

# Were 900 lines opened within the last minute? If not, this one is written down.
.method often()Z
    .locals 10
    invoke-static {}, Landroid/os/SystemClock;->elapsedRealtime()J
    move-result-wide v0
    iget-object v2, p0, Lio/github/cla5hr/lantern/Net;->times:[J
    iget v3, p0, Lio/github/cla5hr/lantern/Net;->count:I
    const/16 v4, 0x384
    rem-int v5, v3, v4
    if-lt v3, v4, :few
    aget-wide v6, v2, v5
    sub-long v6, v0, v6
    const-wide/32 v8, 0xea60
    cmp-long v6, v6, v8
    if-gez v6, :few
    const/4 v0, 0x1
    return v0
    :few
    aput-wide v0, v2, v5
    add-int/lit8 v3, v3, 0x1
    iput v3, p0, Lio/github/cla5hr/lantern/Net;->count:I
    const/4 v0, 0x0
    return v0
.end method

# Something from the thread of a line, now in the window's.
.method said(Lio/github/cla5hr/lantern/Word;)V
    .locals 5
    iget-object v0, p1, Lio/github/cla5hr/lantern/Word;->line:Lio/github/cla5hr/lantern/Line;
    iget v1, p1, Lio/github/cla5hr/lantern/Word;->kind:I
    const/4 v2, 0x3
    if-ne v1, v2, :on
    iget-object v3, p0, Lio/github/cla5hr/lantern/Net;->main:Lio/github/cla5hr/lantern/Main;
    iget v4, v3, Lio/github/cla5hr/lantern/Main;->threads:I
    add-int/lit8 v4, v4, -0x1
    iput v4, v3, Lio/github/cla5hr/lantern/Main;->threads:I
    :on
    iget-boolean v3, v0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v3, :done                   # nobody wants to know any more
    iget-object v4, p1, Lio/github/cla5hr/lantern/Word;->text:Ljava/lang/String;
    if-ne v1, v2, :open
    invoke-virtual {p0, v0, v4}, Lio/github/cla5hr/lantern/Net;->bye(Lio/github/cla5hr/lantern/Line;Ljava/lang/String;)V
    return-void
    :open
    if-nez v1, :read
    const/4 v2, 0x1
    iput-boolean v2, v0, Lio/github/cla5hr/lantern/Line;->open:Z
    :read
    iget v3, p1, Lio/github/cla5hr/lantern/Word;->size:I
    const/4 v2, 0x1
    if-ne v1, v2, :written
    iget v2, v0, Lio/github/cla5hr/lantern/Line;->owed:I
    add-int/2addr v2, v3
    iput v2, v0, Lio/github/cla5hr/lantern/Line;->owed:I
    goto :say
    :written
    iget v2, v0, Lio/github/cla5hr/lantern/Line;->ahead:I
    sub-int/2addr v2, v3
    iput v2, v0, Lio/github/cla5hr/lantern/Line;->ahead:I
    :say
    iget-object v0, v0, Lio/github/cla5hr/lantern/Line;->key:Ljava/lang/String;
    invoke-virtual {p0, v0, v4}, Lio/github/cla5hr/lantern/Net;->answer(Ljava/lang/String;Ljava/lang/String;)V
    :done
    return-void
.end method

# The page has gone: all lines end, and nothing is said.
.method end()V
    .locals 4
    iget-object v0, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v0}, Ljava/util/HashMap;->values()Ljava/util/Collection;
    move-result-object v1
    invoke-interface {v1}, Ljava/util/Collection;->toArray()[Ljava/lang/Object;
    move-result-object v1
    invoke-virtual {v0}, Ljava/util/HashMap;->clear()V
    array-length v2, v1
    :next
    add-int/lit8 v2, v2, -0x1
    if-ltz v2, :done
    aget-object v3, v1, v2
    check-cast v3, Lio/github/cla5hr/lantern/Line;
    invoke-virtual {v3}, Lio/github/cla5hr/lantern/Line;->stop()V
    goto :next
    :done
    return-void
.end method

# Somebody looks at the window again. Lines that were silent while the phone slept are dead most of the time, and nobody has said so:
# they end now, and Moth opens new ones, instead of waiting for an answer that never comes.
.method wake()V
    .locals 5
    iget-object v0, p0, Lio/github/cla5hr/lantern/Net;->lines:Ljava/util/HashMap;
    invoke-virtual {v0}, Ljava/util/HashMap;->values()Ljava/util/Collection;
    move-result-object v1
    invoke-interface {v1}, Ljava/util/Collection;->toArray()[Ljava/lang/Object;
    move-result-object v1
    array-length v2, v1
    :next
    add-int/lit8 v2, v2, -0x1
    if-ltz v2, :done
    aget-object v3, v1, v2
    check-cast v3, Lio/github/cla5hr/lantern/Line;
    iget-boolean v4, v3, Lio/github/cla5hr/lantern/Line;->open:Z
    if-eqz v4, :next                   # these have Watch
    invoke-virtual {v3}, Lio/github/cla5hr/lantern/Line;->idle()Z
    move-result v4
    if-eqz v4, :next
    invoke-virtual {p0, v3}, Lio/github/cla5hr/lantern/Net;->shut(Lio/github/cla5hr/lantern/Line;)V
    goto :next
    :done
    return-void
.end method


# ---- one line to one server -----------------------------------------------------------------------------------------------
.class final Lio/github/cla5hr/lantern/Line;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field final net:Lio/github/cla5hr/lantern/Net;
.field final key:Ljava/lang/String;                # its two letters
.field final host:Ljava/lang/String;
.field final secure:Z
.field final port:I
.field final room:Ljava/util/concurrent/Semaphore;             # so many bytes may still be read before the page has to use some up
.field final mail:Ljava/util/concurrent/LinkedBlockingQueue;   # what the page sends; "" is the end
.field volatile sock:Ljava/net/Socket;
.field volatile over:Z                             # set by the window's thread only
.field volatile last:J                             # when something went over it
.field open:Z                                      # these four belong to the window's thread. Open: the page knows
.field owed:I                                      # bytes that the page got and has not used up
.field ahead:I                                     # bytes that it sent and that are not written yet
.field up:I                                        # all that it sent

.method constructor <init>(Lio/github/cla5hr/lantern/Net;Ljava/lang/String;Ljava/lang/String;ZI)V
    .locals 2
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Line;->net:Lio/github/cla5hr/lantern/Net;
    iput-object p2, p0, Lio/github/cla5hr/lantern/Line;->key:Ljava/lang/String;
    iput-object p3, p0, Lio/github/cla5hr/lantern/Line;->host:Ljava/lang/String;
    iput-boolean p4, p0, Lio/github/cla5hr/lantern/Line;->secure:Z
    iput p5, p0, Lio/github/cla5hr/lantern/Line;->port:I
    new-instance v0, Ljava/util/concurrent/Semaphore;
    const/high16 v1, 0x100000          # a megabyte
    invoke-direct {v0, v1}, Ljava/util/concurrent/Semaphore;-><init>(I)V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Line;->room:Ljava/util/concurrent/Semaphore;
    new-instance v0, Ljava/util/concurrent/LinkedBlockingQueue;
    invoke-direct {v0}, Ljava/util/concurrent/LinkedBlockingQueue;-><init>()V
    iput-object v0, p0, Lio/github/cla5hr/lantern/Line;->mail:Ljava/util/concurrent/LinkedBlockingQueue;
    return-void
.end method

# The page sends n bytes, with the four letters in front. No (0): it sends before the line is open, more than it may at once, or too much in all.
.method give(Ljava/lang/String;I)Z
    .locals 3
    const/4 v2, 0x0
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->open:Z
    if-eqz v0, :no
    iget v0, p0, Lio/github/cla5hr/lantern/Line;->ahead:I
    add-int/2addr v0, p2
    const/high16 v1, 0x200000
    if-gt v0, v1, :no
    iput v0, p0, Lio/github/cla5hr/lantern/Line;->ahead:I
    iget v0, p0, Lio/github/cla5hr/lantern/Line;->up:I
    add-int/2addr v0, p2
    const/high16 v1, 0x2000000         # 32 MB
    if-gt v0, v1, :no
    iput v0, p0, Lio/github/cla5hr/lantern/Line;->up:I
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->mail:Ljava/util/concurrent/LinkedBlockingQueue;
    invoke-virtual {v0, p1}, Ljava/util/concurrent/LinkedBlockingQueue;->offer(Ljava/lang/Object;)Z
    const/4 v2, 0x1
    :no
    return v2
.end method

# The page has used up n bytes: as many more may come, but never more than it really had.
.method used(I)V
    .locals 2
    iget v0, p0, Lio/github/cla5hr/lantern/Line;->owed:I
    if-le p1, v0, :true
    move p1, v0
    :true
    sub-int/2addr v0, p1
    iput v0, p0, Lio/github/cla5hr/lantern/Line;->owed:I
    iget-object v1, p0, Lio/github/cla5hr/lantern/Line;->room:Ljava/util/concurrent/Semaphore;
    invoke-virtual {v1, p1}, Ljava/util/concurrent/Semaphore;->release(I)V
    return-void
.end method

# In the window's thread: the end, wherever its threads are waiting. Closing a line can take a moment, so Broom does it.
.method stop()V
    .locals 3
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v0, :done
    const/4 v0, 0x1
    iput-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->mail:Ljava/util/concurrent/LinkedBlockingQueue;
    const-string v1, ""
    invoke-virtual {v0, v1}, Ljava/util/concurrent/LinkedBlockingQueue;->offer(Ljava/lang/Object;)Z
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->room:Ljava/util/concurrent/Semaphore;
    const/high16 v1, 0x100000
    invoke-virtual {v0, v1}, Ljava/util/concurrent/Semaphore;->release(I)V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;
    if-eqz v0, :done
    :try
    new-instance v0, Ljava/lang/Thread;
    new-instance v1, Lio/github/cla5hr/lantern/Broom;
    invoke-direct {v1, p0}, Lio/github/cla5hr/lantern/Broom;-><init>(Lio/github/cla5hr/lantern/Line;)V
    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V
    :tried
    .catch Ljava/lang/Throwable; {:try .. :tried} :full
    :done
    return-void
    :full                              # no room for a thread: Line looks every ten seconds whether it is over
    move-exception v0
    return-void
.end method

# Silent for a minute, or over.
.method idle()Z
    .locals 6
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v0, :yes
    invoke-static {}, Landroid/os/SystemClock;->elapsedRealtime()J
    move-result-wide v0
    iget-wide v2, p0, Lio/github/cla5hr/lantern/Line;->last:J
    sub-long v0, v0, v2
    const-wide/32 v2, 0xea60
    cmp-long v4, v0, v2
    if-gez v4, :yes
    const/4 v5, 0x0
    return v5
    :yes
    const/4 v5, 0x1
    return v5
.end method

.method touch()V
    .locals 2
    invoke-static {}, Landroid/os/SystemClock;->elapsedRealtime()J
    move-result-wide v0
    iput-wide v0, p0, Lio/github/cla5hr/lantern/Line;->last:J
    return-void
.end method

# From here on, other threads. Something for the page: 0 it is open, 1 so many bytes, 2 so many are written, 3 the last word of this line.
.method tell(IILjava/lang/String;)V
    .locals 2
    new-instance v0, Lio/github/cla5hr/lantern/Word;
    invoke-direct {v0, p0, p1, p2, p3}, Lio/github/cla5hr/lantern/Word;-><init>(Lio/github/cla5hr/lantern/Line;IILjava/lang/String;)V
    iget-object v1, p0, Lio/github/cla5hr/lantern/Line;->net:Lio/github/cla5hr/lantern/Net;
    iget-object v1, v1, Lio/github/cla5hr/lantern/Net;->clock:Landroid/os/Handler;
    invoke-virtual {v1, v0}, Landroid/os/Handler;->post(Ljava/lang/Runnable;)Z
    return-void
.end method

.method public run()V
    .locals 4
    const-string v0, "e"
    :try
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->dial()Ljava/lang/String;
    move-result-object v1
    :tried
    .catch Ljava/lang/Throwable; {:try .. :tried} :failed
    if-nez v1, :no
    :go
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->flow()V
    :gone
    .catch Ljava/lang/Throwable; {:go .. :gone} :broken
    :end
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->hang()V
    const/4 v2, 0x0
    iput-object v2, p0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;      # nothing left for Broom
    const/4 v2, 0x3
    const/4 v3, 0x0
    invoke-virtual {p0, v2, v3, v0}, Lio/github/cla5hr/lantern/Line;->tell(IILjava/lang/String;)V
    return-void
    :broken                            # once bytes flow a failure only ends them: words about it would be taken for some of them
    move-exception v1
    goto :end
    :failed
    move-exception v1
    invoke-virtual {p0, v1}, Lio/github/cla5hr/lantern/Line;->reason(Ljava/lang/Throwable;)Ljava/lang/String;
    move-result-object v1
    :no
    const-string v0, "n"
    invoke-virtual {v0, v1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    goto :end
.end method

# Looks up the name, asks for each address whether it is allowed, and connects to one of the first four, the old kind (IPv4) before the new one.
# -> null: sock is open; else why not.
.method dial()Ljava/lang/String;
    .locals 11
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->host:Ljava/lang/String;
    invoke-static {v0}, Lio/github/cla5hr/lantern/Addresses;->parse(Ljava/lang/String;)[B
    move-result-object v1
    const/4 v9, 0x1
    if-eqz v1, :name
    invoke-static {v1}, Ljava/net/InetAddress;->getByAddress([B)Ljava/net/InetAddress;
    move-result-object v2
    new-array v1, v9, [Ljava/net/InetAddress;
    const/4 v3, 0x0
    aput-object v2, v1, v3
    goto :list
    :name
    invoke-static {v0}, Ljava/net/InetAddress;->getAllByName(Ljava/lang/String;)[Ljava/net/InetAddress;
    move-result-object v1
    :list
    const/4 v2, 0x0                    # why not
    new-instance v3, Ljava/util/ArrayList;
    invoke-direct {v3}, Ljava/util/ArrayList;-><init>()V
    const/4 v4, 0x4                    # how long the addresses of this round are: 4, then 16
    :round
    const/4 v5, 0x0
    :next
    array-length v6, v1
    if-ge v5, v6, :rounded
    aget-object v6, v1, v5
    add-int/lit8 v5, v5, 0x1
    invoke-virtual {v6}, Ljava/net/InetAddress;->getAddress()[B
    move-result-object v7
    array-length v8, v7
    if-ne v8, v4, :next
    invoke-static {v7}, Lio/github/cla5hr/lantern/Addresses;->refuse([B)Ljava/lang/String;
    move-result-object v8
    if-nez v8, :refused
    invoke-static {v7}, Lio/github/cla5hr/lantern/Addresses;->own([B)Ljava/lang/String;
    move-result-object v8
    if-nez v8, :refused
    invoke-virtual {v3, v6}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z
    goto :next
    :refused
    move-object v2, v8
    goto :next
    :rounded
    const/16 v6, 0x10
    if-eq v4, v6, :sorted
    move v4, v6
    goto :round
    :sorted
    const/4 v5, 0x0
    const/4 v7, 0x0                    # what went wrong last
    :try_one
    invoke-virtual {v3}, Ljava/util/ArrayList;->size()I
    move-result v6
    if-ge v5, v6, :none
    const/4 v6, 0x4
    if-ge v5, v6, :none
    iget-boolean v6, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v6, :none
    invoke-virtual {v3, v5}, Ljava/util/ArrayList;->get(I)Ljava/lang/Object;
    move-result-object v6
    check-cast v6, Ljava/net/InetAddress;
    add-int/lit8 v5, v5, 0x1
    :try
    invoke-virtual {p0, v6}, Lio/github/cla5hr/lantern/Line;->call(Ljava/net/InetAddress;)V
    :tried
    .catch Ljava/lang/Exception; {:try .. :tried} :failed
    const/4 v0, 0x0
    return-object v0
    :failed
    move-exception v7
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->hang()V
    goto :try_one
    :none
    if-nez v7, :why
    if-eqz v2, :why                    # over before it began, or a name without an address
    const-string v1, " is at a "
    invoke-virtual {v0, v1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v0, v2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    const-string v1, " address. Lantern only connects to public ones."
    invoke-virtual {v0, v1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    return-object v0
    :why
    invoke-virtual {p0, v7}, Lio/github/cla5hr/lantern/Line;->reason(Ljava/lang/Throwable;)Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method

# Connects to this one address. It is an address, not a name: nothing is looked up again, and no detour (Proxy) is taken.
.method call(Ljava/net/InetAddress;)V
    .locals 7
    new-instance v0, Ljava/net/Socket;
    sget-object v1, Ljava/net/Proxy;->NO_PROXY:Ljava/net/Proxy;
    invoke-direct {v0, v1}, Ljava/net/Socket;-><init>(Ljava/net/Proxy;)V
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Line;->hold(Ljava/net/Socket;)V
    new-instance v1, Ljava/net/InetSocketAddress;
    iget v2, p0, Lio/github/cla5hr/lantern/Line;->port:I
    invoke-direct {v1, p1, v2}, Ljava/net/InetSocketAddress;-><init>(Ljava/net/InetAddress;I)V
    const/16 v3, 0x2710                # ten seconds
    invoke-virtual {v0, v1, v3}, Ljava/net/Socket;->connect(Ljava/net/SocketAddress;I)V
    const/4 v4, 0x1
    invoke-virtual {v0, v4}, Ljava/net/Socket;->setTcpNoDelay(Z)V
    invoke-virtual {v0, v3}, Ljava/net/Socket;->setSoTimeout(I)V
    iget-boolean v1, p0, Lio/github/cla5hr/lantern/Line;->secure:Z
    if-nez v1, :secure
    return-void
    :secure
    invoke-static {}, Ljavax/net/ssl/SSLSocketFactory;->getDefault()Ljavax/net/SocketFactory;
    move-result-object v1
    check-cast v1, Ljavax/net/ssl/SSLSocketFactory;
    iget-object v3, p0, Lio/github/cla5hr/lantern/Line;->host:Ljava/lang/String;
    invoke-virtual {v1, v0, v3, v2, v4}, Ljavax/net/ssl/SSLSocketFactory;->createSocket(Ljava/net/Socket;Ljava/lang/String;IZ)Ljava/net/Socket;
    move-result-object v0
    check-cast v0, Ljavax/net/ssl/SSLSocket;
    invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Line;->hold(Ljava/net/Socket;)V
    # The name in the certificate is part of what is checked. Java leaves that out unless it is asked for: once as a part of the handshake,
    # and once more below, in the way that Android's own guide shows.
    invoke-virtual {v0}, Ljavax/net/ssl/SSLSocket;->getSSLParameters()Ljavax/net/ssl/SSLParameters;
    move-result-object v1
    const-string v2, "HTTPS"
    invoke-virtual {v1, v2}, Ljavax/net/ssl/SSLParameters;->setEndpointIdentificationAlgorithm(Ljava/lang/String;)V
    sget v2, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v5, 0x1d
    if-lt v2, v5, :older               # Android 10 brought the finished TLS 1.3
    const/4 v2, 0x2
    new-array v2, v2, [Ljava/lang/String;
    const-string v5, "TLSv1.3"
    aput-object v5, v2, v4
    goto :kinds
    :older
    new-array v2, v4, [Ljava/lang/String;
    :kinds
    const/4 v6, 0x0
    const-string v5, "TLSv1.2"
    aput-object v5, v2, v6
    invoke-virtual {v1, v2}, Ljavax/net/ssl/SSLParameters;->setProtocols([Ljava/lang/String;)V
    invoke-virtual {v0, v1}, Ljavax/net/ssl/SSLSocket;->setSSLParameters(Ljavax/net/ssl/SSLParameters;)V
    invoke-virtual {v0}, Ljavax/net/ssl/SSLSocket;->startHandshake()V
    invoke-static {}, Ljavax/net/ssl/HttpsURLConnection;->getDefaultHostnameVerifier()Ljavax/net/ssl/HostnameVerifier;
    move-result-object v1
    invoke-virtual {v0}, Ljavax/net/ssl/SSLSocket;->getSession()Ljavax/net/ssl/SSLSession;
    move-result-object v0
    invoke-interface {v1, v3, v0}, Ljavax/net/ssl/HostnameVerifier;->verify(Ljava/lang/String;Ljavax/net/ssl/SSLSession;)Z
    move-result v0
    if-nez v0, :good
    new-instance v0, Ljavax/net/ssl/SSLPeerUnverifiedException;
    invoke-direct {v0, v3}, Ljavax/net/ssl/SSLPeerUnverifiedException;-><init>(Ljava/lang/String;)V
    throw v0
    :good
    return-void
.end method

# The one that stop() has to close. Either it finds it here, or we find that it was over already: one of both happens for certain.
.method hold(Ljava/net/Socket;)V
    .locals 2
    iput-object p1, p0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-eqz v0, :on
    new-instance v0, Ljava/net/SocketException;
    const-string v1, "over"
    invoke-direct {v0, v1}, Ljava/net/SocketException;-><init>(Ljava/lang/String;)V
    throw v0
    :on
    return-void
.end method

.method hang()V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;
    if-eqz v0, :none
    :try
    invoke-virtual {v0}, Ljava/net/Socket;->close()V
    :tried
    .catch Ljava/lang/Throwable; {:try .. :tried} :never
    :none
    return-void
    :never
    move-exception v0
    return-void
.end method

# Reads until the end, and never more than a megabyte ahead of the page.
.method flow()V
    .locals 9
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->touch()V
    const/4 v7, 0x0
    const-string v0, "k"
    invoke-virtual {p0, v7, v7, v0}, Lio/github/cla5hr/lantern/Line;->tell(IILjava/lang/String;)V
    new-instance v0, Ljava/lang/Thread;
    new-instance v1, Lio/github/cla5hr/lantern/Pen;
    invoke-direct {v1, p0}, Lio/github/cla5hr/lantern/Pen;-><init>(Lio/github/cla5hr/lantern/Line;)V
    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;
    invoke-virtual {v0}, Ljava/net/Socket;->getInputStream()Ljava/io/InputStream;
    move-result-object v1
    const v0, 0x8000
    new-array v2, v0, [B
    const/4 v8, 0x0                    # all that came
    :next
    :try
    invoke-virtual {v1, v2}, Ljava/io/InputStream;->read([B)I
    move-result v3
    :tried
    .catch Ljava/net/SocketTimeoutException; {:try .. :tried} :quiet
    if-ltz v3, :end
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->touch()V
    add-int/2addr v8, v3
    const/high16 v0, 0x8000000         # 128 MB
    if-gt v8, v0, :end
    :room
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->room:Ljava/util/concurrent/Semaphore;
    const-wide/16 v4, 0x2710
    sget-object v6, Ljava/util/concurrent/TimeUnit;->MILLISECONDS:Ljava/util/concurrent/TimeUnit;
    invoke-virtual {v0, v3, v4, v5, v6}, Ljava/util/concurrent/Semaphore;->tryAcquire(IJLjava/util/concurrent/TimeUnit;)Z
    move-result v0
    if-nez v0, :say
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->idle()Z
    move-result v0
    if-eqz v0, :room
    return-void
    :say
    iget-boolean v0, p0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v0, :end
    const-string v4, "d"
    new-instance v0, Ljava/lang/String;
    invoke-direct {v0, v2, v7, v7, v3}, Ljava/lang/String;-><init>([BIII)V      # each byte is the letter with its number
    invoke-virtual {v4, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    const/4 v4, 0x1
    invoke-virtual {p0, v4, v3, v0}, Lio/github/cla5hr/lantern/Line;->tell(IILjava/lang/String;)V
    goto :next
    :quiet                             # nothing for ten seconds
    move-exception v0
    invoke-virtual {p0}, Lio/github/cla5hr/lantern/Line;->idle()Z
    move-result v0
    if-eqz v0, :next
    :end
    return-void
.end method

# Why there is no line, in plain words. The innermost of the causes says most.
.method reason(Ljava/lang/Throwable;)Ljava/lang/String;
    .locals 6
    const-string v1, " cannot be reached."
    const/4 v2, 0x0                    # what is wrong with the certificate
    const/16 v4, 0xa
    :next
    if-eqz p1, :said
    add-int/lit8 v4, v4, -0x1
    if-ltz v4, :said
    instance-of v0, p1, Ljava/security/cert/CertificateExpiredException;
    if-eqz v0, :early
    const-string v2, "it has expired"
    goto :deeper
    :early
    instance-of v0, p1, Ljava/security/cert/CertificateNotYetValidException;
    if-eqz v0, :unknown
    const-string v2, "it is not valid yet; is the date on this phone right?"
    goto :deeper
    :unknown
    instance-of v0, p1, Ljava/security/cert/CertPathValidatorException;
    if-eqz v0, :other_name
    const-string v2, "nobody whom this phone trusts stands for it"
    goto :deeper
    :other_name
    instance-of v0, p1, Ljava/security/cert/CertificateException;
    if-nez v0, :name
    instance-of v0, p1, Ljavax/net/ssl/SSLPeerUnverifiedException;
    if-eqz v0, :tls
    :name
    const-string v2, "it is not made out to this name"
    goto :deeper
    :tls
    instance-of v0, p1, Ljavax/net/ssl/SSLException;
    if-eqz v0, :no_name
    const-string v1, " does not manage a secure connection."
    goto :deeper
    :no_name
    instance-of v0, p1, Ljava/net/UnknownHostException;
    if-eqz v0, :silent
    invoke-static {}, Lio/github/cla5hr/lantern/Addresses;->alone()Z
    move-result v0
    if-eqz v0, :nobody
    const-string v0, "This phone is not connected to the internet at the moment."
    return-object v0
    :nobody
    const-string v1, " was not found: there is no computer with this name, or this phone is not online at the moment."
    goto :deeper
    :silent
    instance-of v0, p1, Ljava/net/SocketTimeoutException;
    if-eqz v0, :connect
    const-string v1, " does not answer."
    goto :deeper
    :connect
    instance-of v0, p1, Ljava/net/ConnectException;
    if-eqz v0, :forbidden
    const-string v1, " cannot be reached from here."
    invoke-virtual {p1}, Ljava/lang/Throwable;->getMessage()Ljava/lang/String;
    move-result-object v0
    if-eqz v0, :deeper
    const-string v5, "REFUSED"
    invoke-virtual {v0, v5}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I
    move-result v5
    if-ltz v5, :deeper
    const-string v1, " refused the connection."
    goto :deeper
    :forbidden
    instance-of v0, p1, Ljava/lang/SecurityException;
    if-eqz v0, :deeper
    const-string v0, "This phone does not let Lantern use the internet. Its settings can change that: Apps, Lantern, Permissions."
    return-object v0
    :deeper
    invoke-virtual {p1}, Ljava/lang/Throwable;->getCause()Ljava/lang/Throwable;
    move-result-object p1
    goto :next
    :said
    iget-object v0, p0, Lio/github/cla5hr/lantern/Line;->host:Ljava/lang/String;
    if-eqz v2, :plain
    const-string v1, "The certificate of "
    invoke-virtual {v1, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    const-string v1, " cannot be trusted ("
    invoke-virtual {v0, v1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    invoke-virtual {v0, v2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    const-string v1, "), so Moth did not connect."
    :plain
    invoke-virtual {v0, v1}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method


# Writes what the page sends, in a thread of its own: a server that doesn't take it can only hold up this one.
.class final Lio/github/cla5hr/lantern/Pen;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field final line:Lio/github/cla5hr/lantern/Line;

.method constructor <init>(Lio/github/cla5hr/lantern/Line;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Pen;->line:Lio/github/cla5hr/lantern/Line;
    return-void
.end method

.method public run()V
    .locals 7
    iget-object v0, p0, Lio/github/cla5hr/lantern/Pen;->line:Lio/github/cla5hr/lantern/Line;
    :try
    iget-object v1, v0, Lio/github/cla5hr/lantern/Line;->sock:Ljava/net/Socket;
    invoke-virtual {v1}, Ljava/net/Socket;->getOutputStream()Ljava/io/OutputStream;
    move-result-object v1
    const/4 v4, 0x4
    const/4 v6, 0x2
    :next
    iget-object v2, v0, Lio/github/cla5hr/lantern/Line;->mail:Ljava/util/concurrent/LinkedBlockingQueue;
    invoke-virtual {v2}, Ljava/util/concurrent/LinkedBlockingQueue;->take()Ljava/lang/Object;
    move-result-object v2
    check-cast v2, Ljava/lang/String;
    invoke-virtual {v2}, Ljava/lang/String;->length()I
    move-result v3
    if-eqz v3, :end
    sget-object v5, Ljava/nio/charset/StandardCharsets;->ISO_8859_1:Ljava/nio/charset/Charset;
    invoke-virtual {v2, v5}, Ljava/lang/String;->getBytes(Ljava/nio/charset/Charset;)[B
    move-result-object v2
    sub-int/2addr v3, v4
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Line;->touch()V
    invoke-virtual {v1, v2, v4, v3}, Ljava/io/OutputStream;->write([BII)V
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Line;->touch()V
    const-string v2, "+"
    invoke-static {v3}, Ljava/lang/String;->valueOf(I)Ljava/lang/String;
    move-result-object v5
    invoke-virtual {v2, v5}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v0, v6, v3, v2}, Lio/github/cla5hr/lantern/Line;->tell(IILjava/lang/String;)V
    goto :next
    :tried
    .catch Ljava/lang/Throwable; {:try .. :tried} :broken
    :broken
    move-exception v1
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Line;->hang()V          # then the other thread notices, and says the last word
    :end
    return-void
.end method


# From the threads of a line to the window's.
.class final Lio/github/cla5hr/lantern/Word;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field final line:Lio/github/cla5hr/lantern/Line;
.field final kind:I
.field final size:I
.field final text:Ljava/lang/String;

.method constructor <init>(Lio/github/cla5hr/lantern/Line;IILjava/lang/String;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Word;->line:Lio/github/cla5hr/lantern/Line;
    iput p2, p0, Lio/github/cla5hr/lantern/Word;->kind:I
    iput p3, p0, Lio/github/cla5hr/lantern/Word;->size:I
    iput-object p4, p0, Lio/github/cla5hr/lantern/Word;->text:Ljava/lang/String;
    return-void
.end method

.method public run()V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Word;->line:Lio/github/cla5hr/lantern/Line;
    iget-object v0, v0, Lio/github/cla5hr/lantern/Line;->net:Lio/github/cla5hr/lantern/Net;
    invoke-virtual {v0, p0}, Lio/github/cla5hr/lantern/Net;->said(Lio/github/cla5hr/lantern/Word;)V
    return-void
.end method


# Half a minute after a line was asked for, in the window's thread: is it open?
.class final Lio/github/cla5hr/lantern/Watch;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field final line:Lio/github/cla5hr/lantern/Line;

.method constructor <init>(Lio/github/cla5hr/lantern/Line;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Watch;->line:Lio/github/cla5hr/lantern/Line;
    return-void
.end method

.method public run()V
    .locals 3
    iget-object v0, p0, Lio/github/cla5hr/lantern/Watch;->line:Lio/github/cla5hr/lantern/Line;
    iget-boolean v1, v0, Lio/github/cla5hr/lantern/Line;->open:Z
    if-nez v1, :fine
    iget-boolean v1, v0, Lio/github/cla5hr/lantern/Line;->over:Z
    if-nez v1, :fine
    const-string v1, "n"
    iget-object v2, v0, Lio/github/cla5hr/lantern/Line;->host:Ljava/lang/String;
    invoke-virtual {v1, v2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    const-string v2, " does not answer."
    invoke-virtual {v1, v2}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    iget-object v2, v0, Lio/github/cla5hr/lantern/Line;->net:Lio/github/cla5hr/lantern/Net;
    invoke-virtual {v2, v0, v1}, Lio/github/cla5hr/lantern/Net;->bye(Lio/github/cla5hr/lantern/Line;Ljava/lang/String;)V
    :fine
    return-void
.end method


# Closes a line away from the window's thread: with TLS that says goodbye over the net, and Android ends an app that uses the net there.
.class final Lio/github/cla5hr/lantern/Broom;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field final line:Lio/github/cla5hr/lantern/Line;

.method constructor <init>(Lio/github/cla5hr/lantern/Line;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lio/github/cla5hr/lantern/Broom;->line:Lio/github/cla5hr/lantern/Line;
    return-void
.end method

.method public run()V
    .locals 1
    iget-object v0, p0, Lio/github/cla5hr/lantern/Broom;->line:Lio/github/cla5hr/lantern/Line;
    invoke-virtual {v0}, Lio/github/cla5hr/lantern/Line;->hang()V
    return-void
.end method


# ---- which addresses are allowed ------------------------------------------------------------------------------------------
# relay/addresses.js in this language; the table of blocks comes from there (tools/apk.js puts it in). It works on the bytes of an address, never on
# its text, so that no odd spelling gets past it. tests/web/address_list.js is held against both.
.class final Lio/github/cla5hr/lantern/Addresses;
.super Ljava/lang/Object;

# null, or what is wrong with the name of a computer.
.method static wrong(Ljava/lang/String;)Ljava/lang/String;
    .locals 2
    invoke-static {p0}, Lio/github/cla5hr/lantern/Addresses;->parse(Ljava/lang/String;)[B
    move-result-object v0
    if-nez v0, :fine
    const-string v0, "That is not the name of a computer on the internet."
    invoke-virtual {p0}, Ljava/lang/String;->length()I
    move-result v1
    add-int/lit8 v1, v1, -0x7f
    add-int/lit8 v1, v1, -0x7e         # 253
    if-gtz v1, :no
    const-string v1, "[0-9.]+"
    invoke-virtual {p0, v1}, Ljava/lang/String;->matches(Ljava/lang/String;)Z
    move-result v1
    if-nez v1, :no
    const-string v1, "[A-Za-z0-9_]([A-Za-z0-9_-]{0,62})?(\\.[A-Za-z0-9_]([A-Za-z0-9_-]{0,62})?)+"
    invoke-virtual {p0, v1}, Ljava/lang/String;->matches(Ljava/lang/String;)Z
    move-result v1
    if-eqz v1, :no
    :fine
    const/4 v0, 0x0
    :no
    return-object v0
.end method

# The bytes of an address that is written as one, 4 or 16; null: it isn't.
.method static parse(Ljava/lang/String;)[B
    .locals 1
    invoke-static {p0}, Lio/github/cla5hr/lantern/Addresses;->parse4(Ljava/lang/String;)[B
    move-result-object v0
    if-nez v0, :done
    invoke-static {p0}, Lio/github/cla5hr/lantern/Addresses;->parse6(Ljava/lang/String;)[B
    move-result-object v0
    :done
    return-object v0
.end method

# "1.2.3.4": strictly four decimal numbers.
.method static parse4(Ljava/lang/String;)[B
    .locals 8
    const/4 v0, 0x4
    new-array v0, v0, [B
    const/4 v1, 0x0                    # which of the four
    const/4 v2, 0x0                    # where we are
    invoke-virtual {p0}, Ljava/lang/String;->length()I
    move-result v3
    :number
    const/4 v4, 0x0
    move v5, v2
    :digit
    if-ge v2, v3, :read
    invoke-virtual {p0, v2}, Ljava/lang/String;->charAt(I)C
    move-result v6
    add-int/lit8 v6, v6, -0x30
    if-ltz v6, :read
    const/16 v7, 0x9
    if-gt v6, v7, :wrong
    if-nez v4, :grow                   # a 0 in front of other digits means something else to some
    if-ne v2, v5, :wrong
    :grow
    mul-int/lit8 v4, v4, 0xa
    add-int/2addr v4, v6
    const/16 v7, 0xff
    if-gt v4, v7, :wrong
    add-int/lit8 v2, v2, 0x1
    goto :digit
    :read
    if-eq v2, v5, :wrong
    aput-byte v4, v0, v1
    add-int/lit8 v1, v1, 0x1
    const/4 v7, 0x4
    if-eq v1, v7, :last
    if-ge v2, v3, :wrong
    invoke-virtual {p0, v2}, Ljava/lang/String;->charAt(I)C
    move-result v6
    const/16 v7, 0x2e
    if-ne v6, v7, :wrong
    add-int/lit8 v2, v2, 0x1
    goto :number
    :last
    if-ne v2, v3, :wrong
    return-object v0
    :wrong
    const/4 v0, 0x0
    return-object v0
.end method

# Any way to write an IPv6 address, but none with a zone behind it ("%wlan0").
.method static parse6(Ljava/lang/String;)[B
    .locals 10
    const/16 v0, 0x10
    new-array v0, v0, [B
    const/4 v1, 0x0                    # bytes so far
    const/4 v2, -0x1                   # where "::" was
    const/4 v7, 0x0                    # the letter there
    const/4 v3, 0x0                    # where we are
    invoke-virtual {p0}, Ljava/lang/String;->length()I
    move-result v4
    const/16 v9, 0x2d
    if-gt v4, v9, :wrong
    const-string v5, "::"
    invoke-virtual {p0, v5}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z
    move-result v5
    if-eqz v5, :group
    const/4 v2, 0x0
    const/4 v3, 0x2
    :group
    if-ge v3, v4, :end
    const/4 v5, 0x0                    # its value
    move v6, v3                        # where it begins
    :digit
    if-ge v3, v4, :read
    invoke-virtual {p0, v3}, Ljava/lang/String;->charAt(I)C
    move-result v7
    invoke-static {v7}, Lio/github/cla5hr/lantern/Addresses;->hex(I)I
    move-result v8
    if-ltz v8, :letter
    shl-int/lit8 v5, v5, 0x4
    add-int/2addr v5, v8
    add-int/lit8 v3, v3, 0x1
    sub-int v8, v3, v6
    const/4 v9, 0x4
    if-gt v8, v9, :wrong
    goto :digit
    :letter
    const/16 v9, 0x2e
    if-ne v7, v9, :read
    invoke-virtual {p0, v6}, Ljava/lang/String;->substring(I)Ljava/lang/String;      # the last 32 bits written as IPv4
    move-result-object v5
    invoke-static {v5}, Lio/github/cla5hr/lantern/Addresses;->parse4(Ljava/lang/String;)[B
    move-result-object v5
    if-eqz v5, :wrong
    const/16 v9, 0xc
    if-gt v1, v9, :wrong
    const/4 v6, 0x0
    const/4 v9, 0x4
    :copy
    aget-byte v7, v5, v6
    aput-byte v7, v0, v1
    add-int/lit8 v1, v1, 0x1
    add-int/lit8 v6, v6, 0x1
    if-lt v6, v9, :copy
    goto :end
    :read
    if-eq v3, v6, :wrong
    const/16 v9, 0x10
    if-ge v1, v9, :wrong
    ushr-int/lit8 v8, v5, 0x8
    aput-byte v8, v0, v1
    add-int/lit8 v1, v1, 0x1
    aput-byte v5, v0, v1
    add-int/lit8 v1, v1, 0x1
    if-ge v3, v4, :end
    const/16 v9, 0x3a
    if-ne v7, v9, :wrong
    add-int/lit8 v3, v3, 0x1
    if-ge v3, v4, :wrong
    invoke-virtual {p0, v3}, Ljava/lang/String;->charAt(I)C
    move-result v7
    if-ne v7, v9, :group
    if-gez v2, :wrong
    move v2, v1
    add-int/lit8 v3, v3, 0x1
    goto :group
    :end
    const/16 v9, 0x10
    if-gez v2, :gap
    if-ne v1, v9, :wrong
    return-object v0
    :gap                               # what stood behind "::" belongs at the end
    const/16 v8, 0xe
    if-gt v1, v8, :wrong
    const/4 v7, 0x0
    :shift
    if-le v1, v2, :whole
    add-int/lit8 v1, v1, -0x1
    add-int/lit8 v9, v9, -0x1
    aget-byte v8, v0, v1
    aput-byte v7, v0, v1
    aput-byte v8, v0, v9
    goto :shift
    :whole
    return-object v0
    :wrong
    const/4 v0, 0x0
    return-object v0
.end method

.method static hex(I)I
    .locals 1
    add-int/lit8 p0, p0, -0x30
    if-ltz p0, :no
    const/16 v0, 0x9
    if-le p0, v0, :done
    add-int/lit8 p0, p0, -0x11         # A
    if-ltz p0, :no
    and-int/lit16 v0, p0, -0x21        # a as well
    const/4 p0, 0x5
    if-gt v0, p0, :no
    add-int/lit8 p0, v0, 0xa
    :done
    return p0
    :no
    const/4 p0, -0x1
    return p0
.end method

# null: fine to connect to; else the reason why not.
.method static refuse([B)Ljava/lang/String;
    .locals 3
    if-eqz p0, :none
    array-length v0, p0
    const/4 v1, 0x4
    if-ne v0, v1, :new
    const/4 v1, 0x0
    invoke-static {p0, v1}, Lio/github/cla5hr/lantern/Addresses;->refuse4([BI)Ljava/lang/String;
    move-result-object v0
    return-object v0
    :new
    const/16 v1, 0x10
    if-ne v0, v1, :none
    invoke-static {p0}, Lio/github/cla5hr/lantern/Addresses;->refuse6([B)Ljava/lang/String;
    move-result-object v0
    return-object v0
    :none
    const-string v0, "not an address"
    return-object v0
.end method

# Four bytes from i on, as one number.
.method static value([BI)I
    .locals 4
    const/4 v0, 0x0
    const/4 v1, 0x4
    :next
    shl-int/lit8 v0, v0, 0x8
    aget-byte v2, p0, p1
    and-int/lit16 v2, v2, 0xff
    or-int/2addr v0, v2
    add-int/lit8 p1, p1, 0x1
    add-int/lit8 v1, v1, -0x1
    if-gtz v1, :next
    return v0
.end method

# The table: for each block the four numbers of its address, how many bits of them count, how long the reason is, the reason.
.method static refuse4([BI)Ljava/lang/String;
    .locals 9
    invoke-static {p0, p1}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v0
    const-string v1, "@BLOCKS@"
    invoke-virtual {v1}, Ljava/lang/String;->length()I
    move-result v2
    const/4 v3, 0x0
    :block
    if-ge v3, v2, :public
    const/4 v4, 0x0
    const/4 v5, 0x4
    :number
    shl-int/lit8 v4, v4, 0x8
    invoke-virtual {v1, v3}, Ljava/lang/String;->charAt(I)C
    move-result v6
    or-int/2addr v4, v6
    add-int/lit8 v3, v3, 0x1
    add-int/lit8 v5, v5, -0x1
    if-gtz v5, :number
    invoke-virtual {v1, v3}, Ljava/lang/String;->charAt(I)C
    move-result v5
    rsub-int/lit8 v5, v5, 0x20
    add-int/lit8 v3, v3, 0x1
    invoke-virtual {v1, v3}, Ljava/lang/String;->charAt(I)C
    move-result v6
    add-int/lit8 v3, v3, 0x1
    add-int/2addr v6, v3
    ushr-int v4, v4, v5
    ushr-int v7, v0, v5
    if-ne v4, v7, :not_here
    invoke-virtual {v1, v3, v6}, Ljava/lang/String;->substring(II)Ljava/lang/String;
    move-result-object v0
    return-object v0
    :not_here
    move v3, v6
    goto :block
    :public
    const/4 v0, 0x0
    return-object v0
.end method

# The two bytes from i on.
.method static pair([BI)I
    .locals 2
    aget-byte v0, p0, p1
    and-int/lit16 v0, v0, 0xff
    shl-int/lit8 v0, v0, 0x8
    add-int/lit8 p1, p1, 0x1
    aget-byte v1, p0, p1
    and-int/lit16 v1, v1, 0xff
    or-int/2addr v0, v1
    return v0
.end method

.method static refuse6([B)Ljava/lang/String;          # only 2000::/3 is public at all; some of it is set aside
    .locals 8
    const/4 v5, 0x0
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->pair([BI)I
    move-result v0
    const/4 v5, 0x2
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->pair([BI)I
    move-result v1
    const/4 v5, 0x4
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->pair([BI)I
    move-result v2
    const/16 v5, 0x8
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v3                     # the fifth and sixth group
    const/16 v5, 0xc
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v4                     # the last two
    const/4 v5, 0x0
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v5
    if-nez v5, :alive
    const/4 v5, 0x4
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v5
    if-nez v5, :alive
    const v5, 0xffff
    if-ne v3, v5, :alone
    const-string v0, "mapped IPv4"
    return-object v0
    :alone
    if-nez v3, :alive
    if-nez v4, :one
    const-string v0, "unspecified"
    return-object v0
    :one
    const/4 v5, 0x1
    if-ne v4, v5, :alive
    const-string v0, "loopback"
    return-object v0
    :alive
    ushr-int/lit8 v5, v0, 0x8
    const/16 v6, 0xff                  # ff00::/8
    if-ne v5, v6, :link
    const-string v0, "multicast"
    return-object v0
    :link
    ushr-int/lit8 v5, v0, 0x6
    const/16 v6, 0x3fa                 # fe80::/10
    if-ne v5, v6, :local
    const-string v0, "link-local"
    return-object v0
    :local
    ushr-int/lit8 v5, v0, 0x9
    const/16 v6, 0x7e                  # fc00::/7
    if-ne v5, v6, :known
    const-string v0, "private"
    return-object v0
    :known
    const/16 v6, 0x64
    if-ne v0, v6, :world
    const v6, 0xff9b
    if-eq v1, v6, :translated
    :world
    ushr-int/lit8 v5, v0, 0xd
    const/4 v6, 0x1
    if-ne v5, v6, :reserved
    const/16 v6, 0x2001
    if-ne v0, v6, :tunnel
    const/16 v6, 0x200                 # Teredo, ORCHID, benchmarks
    if-lt v1, v6, :reserved
    const/16 v6, 0xdb8
    if-eq v1, v6, :paper
    :tunnel
    const/16 v6, 0x2002
    if-ne v0, v6, :blackhole
    const-string v0, "tunnelled IPv4"
    return-object v0
    :blackhole
    const/16 v6, 0x2620
    if-ne v0, v6, :paper2
    const/16 v6, 0x4f
    if-ne v1, v6, :paper2
    const v6, 0x8000
    if-eq v2, v6, :reserved
    :paper2
    const/16 v6, 0x3fff
    if-ne v0, v6, :operator
    const/16 v6, 0x1000
    if-lt v1, v6, :paper
    # Networks without IPv4 of their own, mobile ones above all, have a machine that translates: PREFIX::10.0.0.1, with a prefix that only they
    # know, is their inner 10.0.0.1. Nobody else ends an address with a private IPv4 one.
    :operator
    if-nez v3, :public
    const/16 v5, 0xc
    invoke-static {p0, v5}, Lio/github/cla5hr/lantern/Addresses;->refuse4([BI)Ljava/lang/String;
    move-result-object v5
    if-eqz v5, :public
    const-string v6, "private, shared by carriers, loopback, link-local"
    invoke-virtual {v6, v5}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I
    move-result v6
    if-gez v6, :translated
    :public
    const/4 v0, 0x0
    return-object v0
    :translated
    const-string v0, "translated IPv4"
    return-object v0
    :reserved
    const-string v0, "reserved"
    return-object v0
    :paper
    const-string v0, "documentation"
    return-object v0
.end method

# All addresses of this phone. If Android can't say them, no line is opened: better none than one to a neighbour.
.method static cards()Ljava/util/ArrayList;
    .locals 4
    new-instance v0, Ljava/util/ArrayList;
    invoke-direct {v0}, Ljava/util/ArrayList;-><init>()V
    invoke-static {}, Ljava/net/NetworkInterface;->getNetworkInterfaces()Ljava/util/Enumeration;
    move-result-object v1
    if-nez v1, :next
    new-instance v1, Ljava/net/SocketException;
    const-string v2, "no networks"
    invoke-direct {v1, v2}, Ljava/net/SocketException;-><init>(Ljava/lang/String;)V
    throw v1
    :next
    invoke-interface {v1}, Ljava/util/Enumeration;->hasMoreElements()Z
    move-result v2
    if-eqz v2, :all
    invoke-interface {v1}, Ljava/util/Enumeration;->nextElement()Ljava/lang/Object;
    move-result-object v2
    check-cast v2, Ljava/net/NetworkInterface;
    invoke-virtual {v2}, Ljava/net/NetworkInterface;->getInterfaceAddresses()Ljava/util/List;
    move-result-object v2
    invoke-virtual {v0, v2}, Ljava/util/ArrayList;->addAll(Ljava/util/Collection;)Z
    goto :next
    :all
    return-object v0
.end method

# This phone and its neighbours can have public addresses too, with IPv6 in nearly every home. The router keeps strangers away from them,
# but the app stands inside. IPv6: 56 bits are what one home gets. null: the address is somewhere else.
.method static own([B)Ljava/lang/String;
    .locals 9
    invoke-static {}, Lio/github/cla5hr/lantern/Addresses;->cards()Ljava/util/ArrayList;
    move-result-object v0
    const/4 v1, 0x0
    const/4 v8, 0x0
    :next
    invoke-virtual {v0}, Ljava/util/ArrayList;->size()I
    move-result v2
    if-ge v1, v2, :elsewhere
    invoke-virtual {v0, v1}, Ljava/util/ArrayList;->get(I)Ljava/lang/Object;
    move-result-object v2
    add-int/lit8 v1, v1, 0x1
    check-cast v2, Ljava/net/InterfaceAddress;
    if-eqz v2, :next                   # some Androids leave holes in this list
    invoke-virtual {v2}, Ljava/net/InterfaceAddress;->getAddress()Ljava/net/InetAddress;
    move-result-object v3
    if-eqz v3, :next
    invoke-virtual {v3}, Ljava/net/InetAddress;->getAddress()[B
    move-result-object v3
    array-length v4, v3
    array-length v5, p0
    if-ne v4, v5, :next
    const/4 v5, 0x4
    if-ne v4, v5, :new
    invoke-virtual {v2}, Ljava/net/InterfaceAddress;->getNetworkPrefixLength()S
    move-result v4
    const/16 v5, 0x20
    if-gt v4, v5, :single
    const/16 v6, 0x8
    if-ge v4, v6, :size
    :single                            # makes no sense: only the address itself
    move v4, v5
    :size
    sub-int v5, v5, v4
    invoke-static {p0, v8}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v6
    invoke-static {v3, v8}, Lio/github/cla5hr/lantern/Addresses;->value([BI)I
    move-result v7
    ushr-int v6, v6, v5
    ushr-int v7, v7, v5
    if-ne v6, v7, :next
    goto :home
    :new
    const/4 v4, 0x0
    const/4 v5, 0x7
    :byte
    aget-byte v6, p0, v4
    aget-byte v7, v3, v4
    if-ne v6, v7, :next
    add-int/lit8 v4, v4, 0x1
    if-lt v4, v5, :byte
    :home
    const-string v0, "home network"
    return-object v0
    :elsewhere
    const/4 v0, 0x0
    return-object v0
.end method

# Is this phone in no network at all? (Android gives the same error for that as for a name that nobody has.)
.method static alone()Z
    .locals 5
    const/4 v4, 0x1
    :try
    invoke-static {}, Lio/github/cla5hr/lantern/Addresses;->cards()Ljava/util/ArrayList;
    move-result-object v0
    :tried
    .catch Ljava/io/IOException; {:try .. :tried} :none
    const/4 v1, 0x0
    :next
    invoke-virtual {v0}, Ljava/util/ArrayList;->size()I
    move-result v2
    if-ge v1, v2, :alone
    invoke-virtual {v0, v1}, Ljava/util/ArrayList;->get(I)Ljava/lang/Object;
    move-result-object v2
    add-int/lit8 v1, v1, 0x1
    check-cast v2, Ljava/net/InterfaceAddress;
    if-eqz v2, :next
    invoke-virtual {v2}, Ljava/net/InterfaceAddress;->getAddress()Ljava/net/InetAddress;
    move-result-object v2
    if-eqz v2, :next
    invoke-virtual {v2}, Ljava/net/InetAddress;->isLoopbackAddress()Z
    move-result v3
    if-nez v3, :next
    invoke-virtual {v2}, Ljava/net/InetAddress;->isLinkLocalAddress()Z
    move-result v3
    if-nez v3, :next
    const/4 v4, 0x0
    :alone
    return v4
    :none
    move-exception v0
    goto :alone
.end method
