// lets try hack deploy =)
var APP = (function() {
    // some fix js
    var APP = {
        Base: function() {
            this._readyHandlers = [];
            this._unreadyHandlers = [];
            this._ready = false;
            this.$trigger = $('<div>');
            this.one = $.proxy(this.$trigger.one, this.$trigger);
            this.bind = $.proxy(this.$trigger.bind, this.$trigger);
            this.unbind = $.proxy(this.$trigger.unbind, this.$trigger);
            this.trigger = $.proxy(this.$trigger.trigger, this.$trigger);
        }
    };

    APP.Base.prototype = {
        _init: function() {
            var T = this, handlers = this._readyHandlers.slice();
            this._ready = true;
            setTimeout(function() {
                for(var i = 0; i < handlers.length; ++i) handlers[i].call(T);
            }, 0);
            this.trigger('init');

            $('body').addClass('fs-pet');

            nav2 && nav2.gc && nav2.gc(function () {
                $('body').removeClass('fs-pet');
            });
        },
        init: function() {
            this._init();
        },
        _destruct: function() {
            var T = this, handlers = this._unreadyHandlers.slice();
            this._ready = false;
            setTimeout(function() {
                for(var i = 0; i < handlers.length; ++i) handlers[i].call(T);
            }, 0);
            this.trigger('destruct');
        },
        destruct: function() {
            this._destruct();
        },
        ready: function(handler) {
            this._readyHandlers.push(handler);
            if(this._ready) handler.call(this);
        },
        unready: function(handler) {
            this._unreadyHandlers.push(handler);
        },
        isReady: function () {
            return this._ready;
        },
        debugHandlers: function() {
            clog(this.$trigger.data('events'));
        }
    };

    var app = new APP.Base();
    app.Base = APP.Base;

    return app;
})();

(function() {
    APP.buyFM = function(serviceId, count, callback) {
        var T = this;
        if(!serviceId) {
            var serviceId = 15;
        }
        if(!count) {
            var count = 5;
        }
        fs.buy({serviceId: serviceId, params: {fm: count, type: 0}, callback: function(isBuy, isNotMoney, newBalance, additionalInfo) {
            clog('finish', isBuy, isNotMoney, newBalance, additionalInfo);
            if(callback) {
                callback(isBuy, isNotMoney, newBalance, additionalInfo);
            }
        }});
    };
})();


(function() {
    APP.EventQueue = function(busy) {
        var T = this,
            lowestPriority = APP.EventQueue.PRIORITY_DEFAULT;

        this.exec = function(fn, priority) {
            if(!priority) priority = APP.EventQueue.PRIORITY_DEFAULT;

            if(T.busy.length) {
                T.data.push({fn: fn, priority: priority});

                if(priority < lowestPriority) {
                    T.data.sort(function(a, b) { return a.priority > b.priority });
                }
                else if (priority > lowestPriority) {
                    lowestPriority = priority;
                }
                T.busy.push(1);
            }
            else {
                T.busy.push(1);
                fn(T);
            }
        };
        this.release = function() {
            T.busy.shift();
            if(T.data.length) {
                T.data.shift().fn(T);
            }
            else {
                lowestPriority = APP.EventQueue.PRIORITY_DEFAULT;
            }
        };
        this.reset = function(busy) {
            T.data = [];
            T.busy = !!busy ? [] : [1];
            lowestPriority = APP.EventQueue.PRIORITY_DEFAULT;
        };

        this.isBusy = function() {
            return !!T.busy.length;
        };

        this.reset(busy);
    };

    APP.EventQueue.PRIORITY_FIRSTLY = 1;
    APP.EventQueue.PRIORITY_USER = 2;
    APP.EventQueue.PRIORITY_DEFAULT = 3;
    APP.EventQueue.PRIORITY_LOW = 4;
})();

(function() {
    APP.Sale = function(options) {
        $.extend(this, {
            type: APP.Sale.TYPE_NONE,
            discount: 0
        }, options);
    };

    APP.Sale.TYPE_NONE = 0;
    APP.Sale.TYPE_CUSTOM = 1;
    APP.Sale.TYPE_FS = 2;
    APP.Sale.TYPE_FS_SUPER = 3;
    APP.Sale.TYPE_TRIGGER_ENERGY = 4;
    APP.Sale.TYPE_COUPON_ENERGY = 5;

    APP.Sale.ICO_SIZE_SMALL = 'small';
    APP.Sale.ICO_SIZE_MEDIUM = 'medium';
    APP.Sale.ICO_SIZE_BIG = 'big';

    APP.Sale.prototype = {
        isOn: function() {
            if(!this.type || this.type == APP.Sale.TYPE_NONE) {
                return false;
            }
            return true;
        },
        getIcoClassName: function(size) {
            if(!this.isOn()) {
                return false;
            }

            size = size || APP.Sale.ICO_SIZE_MEDIUM;

            var className = '';

            if(this.type == APP.Sale.TYPE_FS) {
                className = 'holidaySaleIco hs' + this.discount;
                switch (size) {
                    case APP.Sale.ICO_SIZE_SMALL: className += ' hsSmall'; break;
                    case APP.Sale.ICO_SIZE_BIG: className += ' hsHuge'; break;
                }
            }
            else if (this.type == APP.Sale.TYPE_FS_SUPER) {
                className = 'holidaySaleIco hsLimited hs' + this.discount;
                switch (size) {
                    case APP.Sale.ICO_SIZE_SMALL: className += ' hsSmall'; break;
                    case APP.Sale.ICO_SIZE_BIG: className += ' hsHuge'; break;
                }
            }
            else {
                className = 'icoSale discount'+this.discount;
                switch (size) {
                    case APP.Sale.ICO_SIZE_SMALL: className += ' icoSaleSmall'; break;
                    case APP.Sale.ICO_SIZE_BIG: className += ' icoSaleBig'; break;
                }
            }

            return className;
        }
    };
})();

(function() {
    APP.currentPet = APP.currentPet || {};
    APP.myPet = APP.myPet || {};
    APP.debug = true;

    var data = APP.modules = APP.m = {},
        collections = {};

    APP.Module = function() {
        APP.Base.call(this);
        this.dfd = new $.Deferred();
    };

    APP.Module.prototype = {};
    $.extend(APP.Module.prototype, APP.Base.prototype);

    APP.Module.prototype.init = function() {
        this.dfd.resolve();
        this._init();
    };

    APP.ModulesCollection = function(modules) {
        $.extend(this, modules);

        var T = this,
            deferreds = [], name;
        for(name in modules) {
            deferreds.push(modules[name].dfd);
        }

        this.ready = function(callback) {
            $.when.apply($, deferreds).done(function() {
                callback.call(T);
            });
        };
    };

    APP.module = function() {
        if(!arguments.length) return undefined;

        if(arguments.length == 1) {
            var name = arguments[0];
            if(!data[name]) data[name] = new APP.Module(name);
            return data[name];
        }

        var hash = [];
        for(i = 0; i < arguments.length; ++i) hash.push(arguments[i]);
        hash = hash.join('__');

        if(collections[hash]) return collections[hash];

        var i, name, modules = {};
        for(i = 0; i < arguments.length; ++i) {
            name = arguments[i];
            modules[name] = APP.module(arguments[i]);
        }

        return collections[hash] = new APP.ModulesCollection(modules);
    };
})();

(function() {
    APP.PropertyList = function(data) {
        $.extend(this, data);

        this.$trigger = $('<div>');
        this.one = $.proxy(this.$trigger.one, this.$trigger);
        this.bind = $.proxy(this.$trigger.bind, this.$trigger);
        this.on = $.proxy(this.$trigger.on, this.$trigger);
        this.unbind = $.proxy(this.$trigger.unbind, this.$trigger);
        this.trigger = $.proxy(this.$trigger.trigger, this.$trigger);
    };

    APP.PropertyList.prototype = {
        update: function(data) {
            for(var i in data) {
                if(this[i] != data[i]) {
                    this.trigger(i, {prop: i, oldVal: this[i], newVal: data[i]});
                }
                this[i] = data[i];
            }
        }
    };
})();

(function() {
    APP.data = {};
    APP.dom = {};
    APP.stata = {};

    APP.ui = new APP.EventQueue();

    APP.ready(function() {
        $.extend(APP.dom, {
            body: $(document.body),
            pagesWrap: $('#pagesWrap'),
            petTopNavigationContainer: $('#petTopNavigationContainer'),
            menuLinks: $('#petTopNavigationContainer .petTopNavigationItem'),
            petPic: $('#petPic'),
            petUsername: $('#petUsername'),
            petMoneyVal: $('#petMoneyValue .val'),
            petAreaWrap: $('#petAreaWrap'),
            petPage: $('#petPage')
        });

        APP.data.pageWidth = APP.dom.pagesWrap.width();
        APP.data.pageHeight = APP.dom.pagesWrap.height() || 400;
        APP.data.swfHome = staticDomain+'/app/pet/swf/';
        APP.data.swfHomeGame = staticDomain+'/app/pet/swf/gameroom/';
        APP.data.roomWidth = APP.dom.petAreaWrap.width() ? APP.dom.petAreaWrap.width() : 1100;

        APP.ui.release();

        $('#petMenuMap a').click(function() {
            if(APP.data.isPetApp || fsLang.config.id != 1) {
                if(pet.popup.getCurrentClass()!='popupPetLandMap wide') {
                    _ajax.get('/pet/ajaxwide/smallPetlandmap', {} ,function(resp) {
                        pet.popup.closeAll(true);
                        pet.popup.data.push([resp,'popupPetLandMap wide']);
                        pet.popup.show();
                    });
                } else {
                    pet.popup.close();
                }
                return false;
            }
        });

        APP.pages.ready(function() {
            /*Для того чтобы при переходе по друзьям линк в шапке всегда вел на серф пользователя, у которого мы в гостях в данный момент*/
            $('#petGameSurfRider a').click(function() {
                document.location = '/sports/index/profile?petId='+APP.currentPet.id+'&from=petheader';
                return false;
            });
            APP.pages.bind('open', function() {
                if(APP.pages.controller.GET.showArrow) {
                    var $obj = $('#'+APP.pages.controller.GET.showArrow);
                    if($($obj).is(':visible')) {
                        setTimeout(function() {
                            APP.ui.exec(function() {
                                pet.quest.arrow.show($($obj), 1500, function() {pet.quest.arrow.hide(); APP.ui.release();});
                            });
                        }, 500);
                    }
                }
            });
        });

        $(document.body).trigger('init');

        if(APP.dom.petPage.width() <= 842)
            APP.dom.petPage.addClass('noBorder');

        var resizeTimeout,
            resizeStarted = false;
        $(window).resize(function(){
            if(APP.dom.petPage.width() <= 842)
                APP.dom.petPage.addClass('noBorder');
            if(APP.dom.petPage.width() > 842)
                APP.dom.petPage.removeClass('noBorder');

            if(APP.m.home && APP.m.home.home && APP.m.home.home.homeRoom){
                if(!resizeStarted && APP.m.home.home.homeRoom.length){
                    APP.m.home.home.homeRoom.animate({left:0},250);
                    resizeStarted = true;
                }

                if(resizeTimeout)clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(function(){
                    APP.data.roomWidth = APP.data.pageWidth = APP.dom.petAreaWrap.outerWidth() ? APP.dom.petAreaWrap.outerWidth() : 1100;
                    APP.m.home.home.maxOffset = Math.max(0, APP.m.home.home.roomWidth-APP.data.pageWidth);
                    APP.m.home.home.roomScrollOffset = 0;
                    APP.m.home.home.scrollStop();
                    resizeStarted = false;
                },500);
            }
        });

        if(false && $.flash && (!$.flash.available || !$.flash.hasVersion('10')) && APP.data.isPetApp === false) {
            $.get('/pet/ajaxwide/flash/?ajax=true', function(data) {
                APP.popup.show({data: data, title: 'Внимание' });
            });
        }

        // при загрузке страницы обновляем APP.currentPet

        APP.pages.ready(function() {
            this.bind('open', function(e, params) {
                if(!params.page.ajaxData || !params.page.ajaxData.pet) return;
                APP.currentPet = new APP.PropertyList(params.page.ajaxData.pet);
            });

            // TODO есть еще operation_start, если что
            APP.bind('operation_finish', function(e, params) {
                if(!params.operation) return;

                var operation = params.operation,
                    newParams = {};

                if(operation.opt_general && operation.opt_general != '') newParams.exp     = APP.currentPet.exp     + operation.opt_general;
                if(operation.opt_health  && operation.opt_health  != '') newParams.health  = APP.currentPet.health  + operation.opt_health;
                if(operation.opt_joy     && operation.opt_joy     != '') newParams.happy   = APP.currentPet.happy   + operation.opt_joy;
                if(operation.opt_hunger  && operation.opt_hunger  != '') newParams.satiety = APP.currentPet.satiety + operation.opt_hunger;
                if(operation.opt_clear   && operation.opt_clear   != '') newParams.clean   = APP.currentPet.clean   + operation.opt_clear;
                if(operation.opt_karma   && operation.opt_karma   != '') newParams.karma   = APP.currentPet.karma   + operation.opt_karma;

                APP.currentPet.update(newParams);
            });
        });

        APP.bind('operation_finish', function(e, params) {
            APP.refresh.exec(params.response);
        });
    });
})();

// добавляем ссылку на попап установки приложения
(function() {
    APP.ready(function() {
        var $footerLinks = $('#footer .petFooter .wrap'),
            $serviceInstallLink;

        var genFunctionForService = function(serviceName) {
            return function() {
                var $link = $('<span>')
                    .append(' | ')
                    .append($('<a>', {href: '#'}).text('Настройки сервиса').click(function() {
                        appSettingsPopup.show(serviceName);
                        return false;
                    }));

                if($serviceInstallLink) {
                    $serviceInstallLink.replaceWith($link);
                } else {
                    $serviceInstallLink = $link.appendTo($footerLinks);
                }
            }
        };

        APP.pages.ready(function() {
            this.bind('close', function() {
                if($serviceInstallLink) {
                    $serviceInstallLink.remove();
                    $serviceInstallLink = null;
                }
            });

            this.get('home').bind('open', genFunctionForService('pethome'));
            this.get('event').bind('open', genFunctionForService('petEvent'));
            this.get('aquarium').bind('open', genFunctionForService('petaquarium'));
        });
    });
})();

var APP = (function(app) {
    app.sounds = {
        swf: false,
        currentMusic: '',
        complete: $.Deferred(),
        settings: { musicOff: false, soundOff: false },
        soundOff: false, musicOff: false,
        cache:  {},

        initialize: function() {
            if(APP.sounds.complete.state() == 'resolved') {return;}
            APP.sounds.swf = $('#flSounds')[0];
            APP.sounds.complete.resolve();
        },
        init: function() {
            if(app.sounds.complete.state() == 'resolved') {return;}
            var flashvars = { soundOff: app.sounds.settings.soundOff, musicOff: app.sounds.settings.musicOff };
            var params = { menu: 'false', wmode: 'opaque', allowScriptAccess: 'always', allowNetworking: 'all' };
            var attributes = { id: 'flSounds', name: 'flSounds', "style": 'position: absolute; left: -2000px;' };
            swfobject.embedSWF(APP.sounds.soundsUrl, 'flSounds', 1000, 1000, '10.0.0', '', flashvars, params, attributes);
        },
        loadSounds:function (list, callback, callbackArr) {
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['loadLibrary']) return;
                for (var lib in list) {
                    try {
                        if (app.sounds.cache[lib]) {
                            continue;
                        }
                        app.sounds.swf.loadLibrary(lib, list[lib], callback, callbackArr);
                    } catch (e) { }
                }
            });
        },
        playSound:function (lib, sound) {
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['playSound']) return;
                if (app.sounds.settings.soundOff) return;
                if (app.sounds.cache[lib]) {
                    try { app.sounds.swf.playSound(lib,sound);
                    } catch (e) { debugUtils.sendError('pet error playing sound:'+lib+' '+sound); }
                } else {
                    var sObj = {};
                    var libPath = staticDomain + '/app/pet/swf/sounds/' + lib + '.swf';
                    sObj[lib] = libPath;
                    app.sounds.cache[lib] = true;
                    app.sounds.loadSounds(sObj, 'APP.sounds.loadComplete', [lib, sound]);
                }
            });
        },
        loadComplete: function(lib, sound) {
            //clog(lib, sound);
            if (sound) {
                app.sounds.playSound(lib, sound);
            }
        },
        playMusic:function (url, fastSwitch) {
            app.sounds.currentMusic = url;
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['playMusic']) return;
                if (app.sounds.settings.musicOff) return;
                fastSwitch = typeof fastSwitch == 'undefined' ? false : fastSwitch;
                try { app.sounds.swf.playMusic(url, fastSwitch);
                } catch (e) { debugUtils.sendError('pet error playing music:'+url); }
            });
        },
        stopMusic:function (fastSwitch) {
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['stopMusic']) return;
                fastSwitch = typeof fastSwitch == 'undefined' ? false : fastSwitch;
                try { app.sounds.swf.stopMusic(fastSwitch);
                } catch (e) { debugUtils.sendError('pet error stopping music'); }
            });
        },
        toggleSound:function () {
            var on;
            if (app.sounds.settings.soundOff) {
                on = true;
                app.sounds.soundOff = false;
                app.sounds.settings.soundOff = false;
                _ajax.post('/pet/ajaxwide/toggleSounds',{type:'sound', off:'false'});
                $('#toggleSound').addClass("on").attr("title", "<strong>Выключить звуки</strong>").tooltip();
            } else {
                on = false;
                app.sounds.soundOff = true;
                app.sounds.settings.soundOff = true;
                _ajax.post('/pet/ajaxwide/toggleSounds',{type:'sound', off:'true'});
                $('#toggleSound').removeClass("on").attr("title", "<strong>Включить звуки</strong>").tooltip();
            }
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['toggleSound']) return;
                try {
                    app.trigger('toggleSound',on);
                    app.sounds.swf.toggleSound(on);
                } catch (e) { debugUtils.sendError('pet error toggling sound'); }
            });
        },
        toggleMusic:function () {
            app.sounds.playMusic(app.sounds.currentMusic);
            var on;
            if(app.sounds.settings.musicOff) {
                on = true;
                app.sounds.musicOff = false;
                app.sounds.settings.musicOff = false;
                _ajax.post('/pet/ajaxwide/toggleSounds',{type:'music', off:'false'});
                $('#toggleMusic').addClass("on").attr("title", "<strong>Выключить музыку</strong>").tooltip();
            } else {
                on = false;
                app.sounds.musicOff = true;
                app.sounds.settings.musicOff = true;
                _ajax.post('/pet/ajaxwide/toggleSounds',{type:'music', off:'true'});
                $('#toggleMusic').removeClass("on").attr("title", "<strong>Включить музыку</strong>").tooltip();
            }
            $.when(app.sounds.complete).then(function () {
                if (!app.sounds.swf['toggleMusic']) return;
                try {
                    app.sounds.swf.toggleMusic(on);
                } catch (e) { debugUtils.sendError('pet error toggling music'); }
                if (on) {
                    if (app.sounds.currentMusic) app.sounds.playMusic(app.sounds.currentMusic,true);
                }
            });
        }
    };
    app.flash = {
    };
    return app;
})(APP);

(function(APP) {
    var handlers = {};

    var _exec = function(data) {
        // вызываем всех обработчиков
        for(var namespace in handlers) {
            for(var i = 0; i < handlers[namespace].length; ++i) {
                handlers[namespace][i](data);
            }
        }
    }

    var refresh = APP.refresh = {
        url: '/pet/ajaxwide/getPetInfo/',
        request: function(params, callback) {
            if(!callback && $.isFunction(params)) {
                callback = params;
                params = {};
            }

            _ajax.get(refresh.url, $.extend({ajax: true, json:1, pet: APP.currentPet.id}, params), function(html, status, response) {
                _exec(response);
                if($.isFunction(callback)) {
                    callback();
                }
            });
        },
        exec: function(data) {
            _exec(data);
        },
        handler: function(handler, namespace) {
            if(!namespace) namespace = 'global';
            if(!handlers[namespace]) handlers[namespace] = [];
            handlers[namespace].push(handler);
        },
        unbindHandlers: function(namespace) {
            if(!namespace) namespace = 'global';
            if(handlers[namespace]) delete handlers[namespace];
        },
        handlers: function() {
            return $.extend({}, handlers);
        }
    };

    APP.ready(function() {
        APP.pages.ready(function() {
            APP.pages.bind('close', function(e, params) {
                if(!(params.page instanceof APP.Page)) return;
                refresh.unbindHandlers(params.page.name);
            });
        });
    });
})(APP);

(function(APP) {
    var controller,
        pages,
        pageTracker,
        tempUrlParams;

    APP.PageError = function(message) {
        this.message = 'Page error: '+message;
    };

    APP.PageStop = function() {};

    APP.PageRoute = function(regex, params, url) {
        if(!(regex instanceof RegExp)) {
            throw new APP.PageError('route "regex" param is not RegExp');
        }
        if(!(params instanceof Array)) {
            throw new APP.PageError('route "params" param is not Array');
        }
        if(typeof url != 'function') {
            throw new APP.PageError('route "url" param is not Function');
        }
        this.regex = regex;
        this.params = params;
        this.url = url;
    };
    APP.PageRoute.prototype = {
        setDefaults: function(defaults) {
            this.defaults = defaults;
        },
        matches: function(url) {
            if(!this.regex.test(url)) {
                return false;
            }
            return this.regex.exec(url).slice(1);
        }
    };

    var Controller = Backbone.Router.extend({
        root: '/pet/',
        initialize: function() {
            if(typeof _gaq != 'undefined' && typeof _gaq._getAsyncTracker == 'function') {
                pageTracker =  _gaq._getAsyncTracker();
            }
            this.routes = {};
            this.params = {};
            this.GET = {};

            // редирект с хэшевых урлов вида /pet/123465/#...
            // через пару месяцев после запуска можно убрать

            var hash = location.hash,
                path = location.pathname;

            if (hash && path.indexOf(this.root) == 0 && path != this.root) {
                if (history && history.replaceState) {
                    history.replaceState({}, document.title, this.root + hash.substr(1));
                }
            }
        },
        openPage: function(pageName, params, getParams) {

            //this.url = url;
            if (getParams) this.GET = getParams;
            if (params) this.params = params;

            var page = pages.get(pageName);

            if(!page) {
                page = pages.getDefault();

            }
            _page_open(page);
        }
    });

    controller = new Controller();

    pages = APP.pages = new APP.Base();

    APP.pages.inited = false;
    APP.pages.controller = controller;
    APP.pages.pages = {};
    APP.pages.current = null;
    APP.pages.urlParams = {};
    APP.pages.defPage = 'home';
    APP.pages.defSeasonPage = 'seasonHome';
    APP.pages.friendsLoaded = false;
    APP.pages.$petAreaWrap = null;
    APP.pages.$pagesWrap = null;
    APP.pages.$pagesLoader = null;
    APP.pages.isOpening = false;

    APP.pages.add = function(name, page) {
        this.pages[name] = page;
    };
    APP.pages.get = function(name) {
        return this.pages[name];
    };
    APP.pages.getDefault = function() {
        if(!this.pages[this.defPage]) {
            throw new APP.PageError('default page "'+this.params.pagename+'" not found!');
        }
        if(APP.data.seasonHomeEnabled){
            return this.pages[this.defSeasonPage];
        } else {
            return this.pages[this.defPage];
        }
    };
    APP.pages.init = function() {
        this.inited = true;
        this.controller = controller;
        this.$petAreaWrap = $('#petAreaWrap');
        this.$pagesWrap = APP.dom.pagesWrap;
        this.$pagesLoader = $('#pagesLoader');
        this.$pagesTopNav = $('#petTopNavigationContainer');

        pages.bind = $.proxy(pages.$pagesWrap.bind, pages.$pagesWrap);
        pages.unbind = $.proxy(pages.$pagesWrap.unbind, pages.$pagesWrap);
        pages.one = $.proxy(pages.$pagesWrap.one, pages.$pagesWrap);
        pages.trigger = $.proxy(pages.$pagesWrap.trigger, pages.$pagesWrap);

        if(document.location.search != '') {
            var param, search = document.location.search.replace('?', '').split('&');
            for(var i = 0; i < search.length; ++i) {
                param = search[i].split('=');
                this.urlParams[param[0]] = param[1];
            }
        }
        this.urlParams.ajax = 1;
        this.urlParams._nav = 1;

        //stats
        this.bind('before_open', function(e, data) { data.page.loadStartTime = new Date(); });
        this.bind('open', function(e, data) {
            data.page.loadTime = new Date() - data.page.loadStartTime;
        });
        this._init();

        Backbone.history.start({pushState: true, root: '/pet/'});
    };
    APP.pages.create = function(name, url) {
        return this.pages[name] = new APP.Page(name, url);
    };
    pages.addTempUrlParams = function(params) {
        tempUrlParams = params;
    };

    pages.showLoader = function() {
        if(APP.data.isPetApp) {
            pages.$petAreaWrap.height(pages.$petAreaWrap.height());
        }
        pages.$petAreaWrap.addClass('ajaxLoading');
    };

    pages.hideLoader = function() {
        if(APP.data.isPetApp) {
            pages.$petAreaWrap.css('height', 'auto');
        }
        pages.$petAreaWrap.removeClass('ajaxLoading');
    };

    function _page_open(page) {
        if(pages.isOpening && pages.loader) {
            pages.loader.reject();
        }
        pages.isOpening = true;
        if(!page.block) {
            page.block = $('#page_'+page.name);
            if(!page.block.size()) {
                page.block = $('<div>', {id:'page_'+page.name, 'class':'page'}).hide().appendTo(pages.$pagesWrap);
            }
        }

        try {
            pages.trigger('before_open', {page: page});
            page.trigger('before_open');

            var prevPage = pages.current;
            if(pages.current) {
                pages.current.close();
            }
            else {
                pages.referrer = document.referrer;
            }
            pages.current = page;

            _page_load(page, function() {
                _page_initBottom(page);
                pages.trigger('open', {page: page, prevPage: prevPage});
                page.trigger('open', {prevPage: prevPage});
                pages.referrer = location.href;
            });
        } catch (e) {
            /*if(!(e instanceof APP.PageStop)) {
                throw e;
            }*/
        }
    }

    function _page_initBottom(page) {
        page.block.show();

        if(page.menuLink && page.routeName !== 'starsclub' && page.id !== 11 && page.id !== 2) {
            APP.dom.menuLinks.removeClass('selected');
            page.menuLink.addClass('selected');
        }

        var currentBottom = $('.bottomSubPanel:visible');
        if(currentBottom.size() && currentBottom.attr('id') != page.bottomId) {
            currentBottom.hide();
        }

        var friendsPanel = $('#bottomPanel'),
            $petBottomNavigation = $('#petBottomNavigation');

        if (!page.noBottomPanel) {
            $petBottomNavigation.slideDown();
        } else {
            $petBottomNavigation.slideUp();
        }


        if(APP.data.newFriends) {
            var showFriends = $.isFunction(page.friends) ? page.friends() : page.friends;

            if(showFriends) {
                APP.friendsPanel.show(function($panel) { $panel.fadeIn(200)});
            } else {
                APP.friendsPanel.hide(function($panel) { $panel.fadeOut(200) });
            }
        } else {
            var friendsVisible = friendsPanel.is(':visible');

            if(page.friends) {
                if(typeof page.ajaxData.friends != 'undefined') {
                    pages.friendsLoaded = true;
                    if(friendsPanel.size()) {
                        friendsPanel.replaceWith(page.ajaxData.friends);
                        friendsPanel = $('#bottomPanel');
                        if(!friendsVisible) {
                            friendsPanel.hide();
                        }
                    } else {
                        pages.$petAreaWrap.after(page.ajaxData.friends);
                        friendsPanel = $('#bottomPanel');
                        friendsPanel.hide();
                    }
                }
                if(!friendsVisible) {
                    friendsPanel.slideDown();
                }
            } else if(friendsPanel.size() && friendsVisible) {
                friendsPanel.slideUp();
            }
        }

        if(page.bottomId) {
            var bottom = $('#'+page.bottomId);

            if(typeof page.ajaxData.bottom != 'undefined') {
                if(bottom.size()) {
                    bottom.replaceWith(page.ajaxData.bottom);
                } else {
                    if( $petBottomNavigation.size()) {
                        $petBottomNavigation.after(page.ajaxData.bottom);
                    } else {
                        pages.$petAreaWrap.after(page.ajaxData.bottom);
                    }
                    bottom = $('#'+page.bottomId).hide();
                }
            }

            if(bottom.size() && !bottom.is(':visible')) {
                bottom.show();
            }

            $('.ttip[title]', bottom).tooltip();
        }
        /*инитим новую петовую нижнюю навигацию для фс 2*/
        if(page.ajaxData.petBottomNav && !page.hideFuckinOldNav){
            $('.petBubble.petBottomNavBubble').remove();
            var $newPetNav = $(page.ajaxData.petBottomNav),
                $navBtnsWrap = $('.btnsWrap',$newPetNav),
                $petStockBtn = $('#petStock',$newPetNav),
                $petWorldBtn = $('#petWorld',$newPetNav),
                $petGuestGames = $('#petGuestGames',$newPetNav),
                $petBottomNavigationPanel = $('#petBottomNavigationPanel',$petBottomNavigation);

            $petBottomNavigationPanel.empty().show();
            $newPetNav.appendTo($petBottomNavigationPanel);
            $navBtnsWrap.delay(1000).fadeIn(200,function(){
                $('.ttip[title]', $newPetNav).tooltip();

                if($petStockBtn.length && $('.petBubbleContent',$petStockBtn).length){
                    var $buContent = $('.petBubbleContent',$petStockBtn).html();
                    $('.petBubbleContent',$petStockBtn).remove();
                    APP.bubble($petStockBtn[0],$buContent,{'cssClass':'petBottomNavBubble petStock'});
                    $('.petBottomNavBubble.petStock .item').tooltip();
                }

                if($petWorldBtn.length && $('.petBubbleContent',$petWorldBtn).length){
                    var $buContent = $('.petBubbleContent',$petWorldBtn).html();
                    $('.petBubbleContent',$petWorldBtn).remove();
                    APP.bubble($petWorldBtn[0],$buContent,{'cssClass':'petBottomNavBubble petWorld w-135px'});
                    $('.petBottomNavBubble.petWorld .item').tooltip();
                }

                if($petGuestGames.length && $('.petBubbleContent',$petGuestGames).length){
                    var $buContent = $('.petBubbleContent',$petGuestGames).html();
                    $('.petBubbleContent',$petGuestGames).remove();
                    APP.bubble($petGuestGames[0],$buContent,{'cssClass':'petBottomNavBubble petGuestGames w-135px'});
                    $('.petBottomNavBubble.petGuestGames .item').tooltip();
                }
            });
        } else if(APP.data.seasonHomeEnabled && !page.ajaxData.petBottomNav){
            $('#petBottomNavigationPanel').hide();
        }
    }

    function _page_load(page, callback) {
        function loaded(html, status, data) {
            pages.ajax = null;
            pages.loader = null;
            if(data.redirect) {
                document.location.href = data.redirect;
                return;
            }
            if(typeof html != 'undefined') {
                page.block.empty().html(html);
            }
            pages.$petAreaWrap.removeAttr('class').addClass('page_'+page.name);
            page.ajaxData = data;
            // vip, zombie etc
            var $body = APP.dom.body.removeClass(APP.data.bodyClasses.join(' ') + ' skinHoliday');
            if(page.useBodyClass && data.bodyClass && data.bodyClass != 'space') {
                $body.addClass(data.bodyClass);
            } else {
                $body.addClass('skinHoliday');
            }
            if((typeof disableGA == 'undefined' || !disableGA) && pageTracker) {
                pageTracker._trackPageview(page.prepareGaUrl());
            }
            pages.isOpening = false;
            pages.hideLoader();

            //update king rotator
            if (window.king && king.rotator.hasOwnProperty('timing') && fsNow() - king.rotator.timing > 2000) {
                king.rotator.timing = fsNow();
                king.rotator.multiRenew();
            }

            // Triggering event to nav2 to reload left menu if needed
            $(window).trigger('petPageLoad', [location.href]);

            if($.isFunction(callback)) {
                callback();
            }
        };
        // не вынесены в pages.init(), т.к. могут меняться
        var params = {referrer: encodeURIComponent(pages.referrer)},
            dfd = pages.loader = $.Deferred(),
            dfdPromise = dfd.promise();

        if(page.id) {
            params.currentPage = page.pageId;
        }
        $.extend(params, pages.urlParams, controller.GET, page.prepareUrlParams(), tempUrlParams || {});
        tempUrlParams = {};

        pages.isOpening = true;
        pages.showLoader();
        pages.ajax = _ajax.get(page.url, params, dfd.resolve, true, true);

        dfd.done(loaded);
        dfd.fail(pages.ajax.abort);

        return dfdPromise;
    }

    APP.Page = function(name, url) {
        this.name = name;
        this.url = url;
        this.routeName = 'default';
        this.doOperationUrl = APP.data.doOperationUrl;
        this.timers = [];
        var $e = $('<div>');
        this.one = $.proxy($e.one, $e);
        this.bind = $.proxy($e.bind, $e);
        this.unbind = $.proxy($e.unbind, $e);
        this.trigger = $.proxy($e.trigger, $e);
    }
    APP.Page.prototype = {
        toString: function() {
            return this.name;
        },
        prepareUrlParams: function() {
            return {};
        },
        prepareRouteParams: function() {
            return {pagename: this.name};
        },
        prepareGaUrl: function() {
            return '/auth/Pet/'+this.name+'/';
        },
        open: function(customRouteParams, customGETParams) {
            return console.error('page.open is deprecated');
            var routeParams = {};
            $.extend(routeParams, this.prepareRouteParams(), customRouteParams || {});
            controller.setUrl(controller.getRoute(this.routeName).url(routeParams), customGETParams);
        },
        routeUrl: function() {
            return controller.getRoute(this.routeName).url(this.prepareRouteParams());
        },
        refresh: function() {
            if(this != pages.current) {
                return;
            }
            var T = this;
            pages.trigger('close', {page: this});
            this.trigger('close');
            _page_load(this, function() {
                _page_initBottom(T);
                pages.trigger('open', {page: T});
                T.trigger('open');
            });
        },
        close: function() {
            pages.trigger('close', {page: this});
            this.trigger('close');
            //this.clearTimers();
            this.block.hide();
            this.block.empty();
            if(pages.current == this) {
                pages.current = null;
            }
            this.ajaxData = null;
            pet.popup.closeAll();
        },
        extend: function(obj) {
            $.extend(this, obj);
        },
        correctUrl: function() {
            return false;
        },
        doOperation: function(operation, customParams, someParam, dfdFinish) {
            return APP.doOperation(operation, customParams, this.doOperationUrl, dfdFinish);
        }
    };

    APP.ready(function() {
        // маршруты должны быть в порядке от общего к частному
        // можно использовать regExp либо бэкбоновский формат маршрута
        // для regExp выражений обязательно вконце добавить ([\?]{1}.*)? для обработки get параметров

        controller.route(':pageName(/)', function(pageName, getParams) {
            this.openPage(pageName, {}, getParams);
        });

        controller.route(/^([0-9]+)\/(\w+)\/?([\?]{1}.*)?$/, function(petId, pageName, getParams) {
            this.openPage(pageName, {petId: petId}, getParams);
        });

        controller.route(':petId/street/(:streetName)(/)', function(petId, streetName, getParams) {
            this.openPage('street', {streetName: streetName, pet: petId}, getParams);
        });

        controller.route(/^([0-9]+)\/(?:room([0-9]+))?\/?([\?]{1}.*)?$/, function(petId, roomId, getParams) {
            if(APP.data.seasonHomeEnabled){//для загрузки сезонок в домике
                this.openPage('seasonHome', {roomId: roomId, petId: petId}, getParams);
            } else {
                this.openPage('home', {roomId: roomId, petId: petId}, getParams);
            }
        });

        controller.route(/^([0-9]+)\/(?:room([0-9]+))?\/(?:home([0-9]+))?\/(?:(\w+))?\/?([\?]{1}.*)?$/, function(petId, roomId, homeId, pageName, getParams) {
            if(pageName && petId && homeId && roomId){
                this.openPage('seasonHome_' + pageName, {roomId: roomId,homeId:homeId, petId: petId}, getParams);
            } else {
                this.openPage('seasonHome', {roomId: roomId,homeId:homeId, petId: petId}, getParams);
            }
        });

        controller.route('(:petId)/shop/:shopId(/)', function(petId, shopId, getParams) {
            this.openPage('clothes_shop', {petId: petId, shopId: shopId}, getParams);
        });

        controller.route(/^([0-9]+)?\/shop\/(furniture|karma)\/?([\?]{1}.*)?$/, function(petId, shopType, getParams) {
            this.openPage('furniture_shop', {petId: petId, shopType: shopType}, getParams);
        });

        controller.route('magicroom(/:room)(/)', function(room, getParams) {
            if (room !== APP.data.mroomRoom) {
                room = APP.data.mroomRoom;
                this.navigate(this.toFragment('magicroom/' + room + '/', getParams), {replace: true});
            }
            this.openPage('secretroom', {room: room}, getParams); // refactored version of magicroom
        });

        controller.route('magicroom/:room/furniture/(?:collection)', function(room, collection, getParams) {
            this.openPage('secretroom_furn', { room: room, collection: collection }, getParams);
        });

        controller.route('starsclub(/:pageName)(/)', function(pageName, getParams) {
            if (!pageName) pageName = 'gates';
            this.openPage(pageName, {}, getParams);
        });

        controller.route('event/starShop(/)', function(getParams) {
            this.openPage('event_star_shop', {}, getParams);
        });

        controller.route('(/)', function(getParams) {
            this.navigate(this.toFragment(APP.currentPet.id + '/', getParams), {replace: true});
            if(APP.data.seasonHomeEnabled){//для загрузки сезонок в домике
                this.openPage('seasonHome', {}, getParams);
            } else {
                this.openPage('home', {}, getParams);
            }
        });

        controller.route('(:petId)/pair/', function(petId,getParams) {
            this.openPage('pair', {petId: petId}, getParams);
        });
        controller.route('event/furnitureShop/', function(params) {
            this.openPage('event_furniture', {}, params);
        });
        controller.route('magicsphere(/:sphereId)(/)', function(sphereId,getParams) {
            this.openPage('magicsphere', {sphereId: sphereId}, getParams);
        });

        /*        controller.addRoute('home', /^(\d+)(?:(?:\/)room(\d+))?$/, ['petId', 'room'], function(params) {
         return params.petId+(params.room ? '/room'+params.room : '')
         }).setDefaults({pagename: 'home'});

         controller.addRoute('street', /^street\/(friends|vip|elisey|shop)$/, ['streetName'], function(params) {
         return '';
         }).setDefaults({pagename: 'street'});

         controller.addRoute('pet', /^(\d+)\/(home|achievements|wardrobe|supply|furniture|progress|aquarium|garage|contest)$/, ['petId', 'pagename'], function(params) {
         return params.petId+'/'+params.pagename
         });

         controller.addRoute('magicroom', /^magicroom(?:(?:\/)(\d|vip|valentine|my|cats|dogs)(?:(?:\/)(\d+))?)?$/, ['room', 'pet'], function(params) {
         return 'magicroom'+(params.room ? '/' + params.room : '') + (params.pet ? '/' + params.pet : '');
         }).setDefaults({pagename: 'magicroom'});

         controller.addRoute('shopstreet', /^(?:(\d+)\/)?shopstreet(?:\/(boutique))?$/, ['petId','boutique'], function(params) {
         return (params.petId ? params.petId+'/' : '')+'shopstreet'
         }).setDefaults({pagename: 'shopstreet'});

         controller.addRoute('clothes_shop', /^(?:(\d+)\/)?shop\/(\d+)?$/, ['petId', 'shopId'], function(params) {
         return (params.petId ? params.petId+'/' : '')+'shop/'+params.shopId
         }).setDefaults({pagename: 'clothes_shop'});

         controller.addRoute('furniture_shop', /^(?:(\d+)\/)?shop\/(furniture|karma)(?:\/(my))?$/, ['petId', 'shopType','my'], function(params) {
         return (params.petId ? params.petId+'/' : '')+'shop/'+params.shopType+(params.my ? '/my' : '')
         }).setDefaults({pagename: 'furniture_shop'});

         controller.addRoute('gameroom', /^gameroom(?:(?:\/)(\d+))?$/, ['gameId'], function(params) {
         return 'gameroom'+(params.gameId ? '/'+params.gameId : '')
         }).setDefaults({pagename: 'gameroom'});

         controller.addRoute('dragon', /^dragon(?:(?:\/)(\d+))?$/, ['pet'], function(params) {
         return 'dragon' + (params.pet ? '/' + params.pet : '');
         }).setDefaults({pagename: 'dragon'});

         controller.addRoute('event', /^event(?:\/(\d+))?(?:\/invite(\d+))?(?:\/(help))?$/, ['pet','invitePet','help'], function(params) {
         return 'event' + (params.pet ? '/' + params.pet : '') + (params.invitePet ? '/invite' + params.invitePet : '') + (params.help ? '/help' : '');
         }).setDefaults({pagename: 'event'});

         controller.addRoute('event_boss', /^event\/boss$/, [], function(params) {
         return 'event/boss';
         }).setDefaults({pagename: 'event_boss'});

         controller.addRoute('event_star_shop', /^event\/starShop$/, [], function(params) {
         return 'event/starShop';
         }).setDefaults({pagename: 'event_star_shop'});

         controller.addRoute('event_furniture', /^event\/furniture$/, [], function(params) {
         return 'event/furniture';
         }).setDefaults({pagename: 'event_furniture'});

         controller.addRoute('event_map', /^event\/map/, [], function(params) {
         return 'event/map';
         }).setDefaults({pagename: 'event_map'});

         controller.addRoute('event_vip_bar', /^event\/vip_bar/, [], function(params) {
         return 'event/vip_bar';
         }).setDefaults({pagename: 'event_vip_bar'});

         controller.addRoute('yard_japan', /^(?:(\d+)\/)?yard\/japan$/, ['pet'], function(params) {
         return (params.petId ? params.pet+'/' : '')+'yard/japan'
         }).setDefaults({pagename: 'yard_japan'});

         controller.addRoute('yard', /^(?:(\d+)\/)?yard(?:(?:\/)(japan|dragon))?$/, ['pet', 'location'], function(params) {
         return (params.petId ? params.pet+'/' : '')+'yard'+(params.location ? '/'+params.location : '')
         }).setDefaults({pagename: 'yard'});

         controller.addRoute('starsclub', /^(starsclub|vip)(?:(?:\/)([a-zA-Z0-9-_]+))?$/, ['starsclub','pagename'], function(params) {
         return 'starsclub/'+params.pagename;
         }).setDefaults({pagename: 'gates'});

         controller.addRoute('pair', /^pair(?:\/(\d+))?$/, ['pet'], function(params) {
         return 'pair' + (params.pet ? '/' + params.pet : '');
         }).setDefaults({pagename: 'pair'});

         controller.addRoute('default', /^([a-zA-Z0-9-_]+)$/, ['pagename'], function(params) {
         return params.pagename
         });*/
        pages.create('cards', '/petHome/cards').extend({
            id: 667,
            routeName: 'cards',
            friends: false
        });

        pages.create('confrontation', '/petHome/confrontation').extend({
            id: 668,
            routeName: 'confrontation',
            friends: true
        });

        pages.create('otherapps', '/pet/otherapps').extend({
            id: 100,
            routeName: 'otherapps',
            friends: false,
            bottomId: 'otherApps',
            petBottomNav: 0,
            noBottomPanel:true,
            useBodyClass: true
        });
        // !furniture_shop
        pages.create('furniture_shop', '/pet/display/shoproom/').extend({
            id: 7,
            routeName: 'furniture_shop',
            friends: false,
            bottomId: 'furnitureShopBottom',
            prepareGaUrl: function() { return '/auth/Pet/shop/'+(controller.params.shopType == 'karma' ? 'karma' : 'furniture')+'/'+(controller.params.petId ? 'gift/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId, shopType: controller.params.shopType} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.data.myPetId, id: controller.params.shopType == 'karma' ? 2 : 1} }
        });

        // !quests
        pages.create('quests', '/petHome/quests').extend({
            id: 666,
            routeName: 'default',
            friends: false
        });

        // !clothes_shop
        pages.create('clothes_shop', '/pet/shop/').extend({
            id: 7,
            routeName: 'clothes_shop',
            friends: false,
            bottomId: 'clothesShopBottom',
            prepareGaUrl: function() { return '/auth/Pet/shop/shop'+controller.params.shopId+'/'+(controller.params.petId ? 'gift/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId, shopId: controller.params.shopId} },
            prepareUrlParams: function() { return {pet: controller.params.petId ||APP.data.myPetId, id: controller.params.shopId} }
        });

        // !shopstreet
        pages.create('shopstreet', '/pet/shop/').extend({
            id: 15,
            routeName: 'shopstreet',
            friends: false,
            bottomId: 'bottomShopstreetAuction',
            menuLink: $('#petMenuShop a'),
            prepareGaUrl: function() { return '/auth/Pet/shopstreet/' },
            prepareRouteParams: function() { return {petId: controller.params.petId } },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.data.myPetId} }
        });

        // !home
        pages.create('home', '/pet/ajaxwide/room/').extend({
            id: 1,
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            //doOperationUrl: '',
            routeName: 'home',
            friends: true,
            petBottomNav: 1,
            bottomId: 'bottomPanelEvents',
            menuLink: $('#petTopNavigationContainer #petHomeTopIco'),
            useBodyClass: true,
            prepareGaUrl: function() {
                var room = controller.params.room || 1;
                return '/auth/Pet/home/room'+room+'/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '');
            },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'home'} },
            prepareUrlParams: function() {
                var params = {
                    pet: controller.params.petId || APP.currentPet.id
                };
                if(typeof controller.params.roomId != 'undefined') {
                    params.roomId = controller.params.roomId;
                }
                return params;
            },
            changeRoom: function(newRoomId) {
                roomId = newRoomId;
                this.refresh();
            },
            correctUrl: function() {
                /*                if (!/^\/pet\/[0-9]+\/$/.test(location.pathname)) {
                 var params = this.prepareUrlParams(),
                 href = '/pet/' + params.pet + '/' + location.hash;
                 if (window.history && window.history.replaceState) {
                 window.history.replaceState({}, window.title, href);
                 }
                 else {
                 location.href = href;
                 }
                 }*/
            }
        });

        //!seasonHome
        pages.create('seasonHome', '/petHome/').extend({
            id: 100,
            //doOperationUrl: '',
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            routeName: 'seasonHome',
            friends: true,
            petBottomNav: 0,
            bottomId: 'bottomSeasonTop',
            menuLink: $('#petTopNavigationContainer #petHomeTopIco'),
            useBodyClass: true,
            prepareGaUrl: function() {
                var room = controller.params.room || 1;
                return '/auth/Pet/seasonHome/room'+room+'/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '');
            },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id,roomId: controller.params.roomId || 1,homeId: controller.params.homeId || 1, pagename: 'seasonHome'} },
            prepareUrlParams: function() {
                var params = {
                    pet: controller.params.petId || APP.currentPet.id
                };
                if(typeof controller.params.roomId != 'undefined') {
                    params.roomId = controller.params.roomId;
                }
                if(typeof controller.params.homeId != 'undefined') {
                    params.homeId = controller.params.homeId;
                }
                return params;
            },
            changeRoom: function(newRoomId) {
                roomId = newRoomId;
                this.refresh();
            }
        });

        //!seasonHome_edit
        pages.create('seasonHome_edit', '/petHome/furniture/').extend({
            id: 101,
            //doOperationUrl: '',
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            routeName: 'seasonHome',
            friends: false,
            noBottomPanel:true,
            petBottomNav: 0,
            bottomId: 'bottomSeasonEdit',
            menuLink: $('#petTopNavigationContainer #petHomeTopIco'),
            useBodyClass: true,
            //prepareGaUrl: function() {
            //    var room = controller.params.room || 1;
            //    return '/auth/Pet/seasonHome/room'+room+'/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '');
            //},
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id,roomId: controller.params.roomId || 1,homeId: controller.params.homeId || 1, pagename: 'seasonHome_edit'} },
            prepareUrlParams: function() {
                var params = {
                    pet: controller.params.petId || APP.currentPet.id
                };
                if(typeof controller.params.roomId != 'undefined') {
                    params.roomId = controller.params.roomId;
                }
                if(typeof controller.params.homeId != 'undefined') {
                    params.homeId = controller.params.homeId;
                }
                return params;
            },
            changeRoom: function(newRoomId) {
                roomId = newRoomId;
                this.refresh();
            }
        });

        //!seasonHome_shop
        pages.create('seasonHome_shop', '/petHome/furniture/shop/').extend({
            id: 101,
            //doOperationUrl: '',
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            routeName: 'seasonHome',
            friends: false,
            petBottomNav: 0,
            bottomId: 'bottomSeasonShop',
            menuLink: $('#petTopNavigationContainer #petHomeTopIco'),
            useBodyClass: true,
            //prepareGaUrl: function() {
            //    var room = controller.params.room || 1;
            //    return '/auth/Pet/seasonHome/room'+room+'/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '');
            //},
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id,roomId: controller.params.roomId || 1,homeId: controller.params.homeId || 1, pagename: 'seasonHome_edit'}; },
            prepareUrlParams: function() {
                var params = {
                    pet: controller.params.petId || APP.currentPet.id
                };
                if(typeof controller.params.roomId != 'undefined') {
                    params.roomId = controller.params.roomId;
                }
                if(typeof controller.params.homeId != 'undefined') {
                    params.homeId = controller.params.homeId;
                }
                return params;
            },
            changeRoom: function(newRoomId) {
                roomId = newRoomId;
                this.refresh();
            }
        });

        // !supply
        pages.create('supply', '/pet/supply/').extend({
            id: 11,
            routeName: 'pet',
            friends: true,
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/supply/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'supply'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !aquarium
        pages.create('aquarium', '/pet/aquarium/render/').extend({
            id: 11,
            routeName: 'pet',
            friends: true,
            useBodyClass: true,
            menuLink: $('#petTopNavigationContainer #petAquariumTopIco'),
            prepareGaUrl: function() { return '/auth/Pet/home/aquarium/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'aquarium'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !garage
        pages.create('garage', '/pet/garage/render/').extend({
            routeName: 'pet',
            friends: true,
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/garage/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'garage'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !gamepark
        pages.create('gamepark', '/pet/display/gamepark/').extend({
            friends: true
        });

        // !street
        pages.create('street', '/pet/street/').extend({
            friends: true,
            routeName: 'street',
            useBodyClass: true,
            bottomId: 'streetBottomPanel',
            prepareRouteParams: function() { return { pagename: 'street', street: controller.params.streetName } },
            prepareUrlParams: function() {
                switch (controller.params.streetName) {
                    case 'vip': return { street: 1 }; break;
                    case 'elisey':  return { street: 2 }; break;
                    case 'shop':  return { street: 3 }; break;
                    default: return { street: 0 };
                }
            }
        });

        // !achievements
        pages.create('achievements', '/pet/achievements/').extend({
            id: 9,
            routeName: 'pet',
            friends: true,
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/achievements/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'achievements'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !wardrobe
        pages.create('wardrobe', '/pet/wardrobe/').extend({
            id: 12,
            routeName: 'pet',
            friends: true,
            bottomId: 'petBottomWardrobe',
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/wardrobe/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'wardrobe'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !furniture
        pages.create('furniture', '/pet/furniture/').extend({
            id: 10,
            routeName: 'pet',
            bottomId: 'petBottomFurniture',
            friends: true,
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/furniture/'+(APP.currentPet.id == APP.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {pagename: 'furniture', petId: controller.params.petId || APP.currentPet.id} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !progress
        pages.create('progress', '/pet/progress/').extend({
            id: 14,
            routeName: 'pet',
            friends: true,
            useBodyClass: true,
            prepareGaUrl: function() { return '/auth/Pet/home/progress/'+(APP.currentPet.id == APP.data.myPetId ? 'self/' : '') },
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id, pagename: 'progress'} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} }
        });

        // !gameroom
        pages.create('gameroom', '/pet/gameroom/render/').extend({
            id: 2,
            doOperationUrl: '/pet/gameroom/doaction/',
            friends: true,
            bottomId: 'bottomGamesList',
            menuLink: $('#petTopNavigationContainer #petGameRoomIco'),
            prepareGaUrl: function() { return '/auth/Pet/gameroom/' }
        });

        // !worldmap
        pages.create('worldmap', '/pet/ajaxwide/petlandmap').extend({
            friends: false,
            menuLink: $('#petMenuMap a'),
            prepareGaUrl: function() { return '/auth/Pet/worldmap/' }
        });

        // !refactored version of magicroom
        pages.create('secretroom', '/pet/secretroom/').extend({
            friends: function(){
                return (pages.controller.params.room == 'my') ? true : false;
            },
            petBottomNav: 1,
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            bottomId: 'secretroomBottom',
            menuLink: $('#petTopNavigationContainer #petGameMagicroom'),
            prepareGaUrl: function() { return '/auth/Pet/magicroom/'+(controller.params.room ? 'room'+controller.params.room+'/': '') },
            prepareRouteParams: function() {
                var params = {pagename: 'secretroom'};
                if(controller.params.room) {
                    params.room = controller.params.room;
                }
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.room) {
                    params.room = controller.params.room;
                }
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            correctUrl: function() {
                if(!controller.params.room) {
                    return controller.getRoute('secretroom').url({room: APP.data.mroomRoom})+(controller.search ? '?'+controller.search : '');
                }
                return false;
            }
        });
        pages.create('secretroom_furn', '/pet/secretroom/furns/').extend({
            friends: function(){
                return (pages.controller.params.room == 'my') ? true : false;
            },
            petBottomNav: 1,
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            bottomId: 'secretroomBottom',
            menuLink: $('#petTopNavigationContainer #petGameMagicroom'),
            prepareGaUrl: function() { return '/auth/Pet/magicroom/'+(controller.params.room ? 'room'+controller.params.room+'/': '') },
            prepareRouteParams: function() {
                var params = { pagename: 'secretroom_furn' };
                if(controller.params.room) {
                    params.room = controller.params.room;
                }
                if(controller.params.collection) {
                    params.collection = controller.params.collection;
                }
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.room) {
                    params.room = controller.params.room;
                }
                if(controller.params.collection) {
                    params.collection = controller.params.collection;
                }
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            }
        });

        //!magicsphere
        pages.create('magicsphere', '/petHome/magicSphere/index/').extend({
            id: 107,
            routeName: 'magicsphere',
            bottomId:'bottomPetMagicSphere',
            friends: false,
            prepareGaUrl: function() { return '/auth/Pet/magicsphere/' },
            prepareRouteParams: function() {
                var params = {pagename: 'magicsphere'};
                if(controller.params.sphereId) {
                    params.sphereId = controller.params.sphereId;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.sphereId) {
                    params.sphereId = controller.params.sphereId;
                }
                return params;
            }
        });

        // !dragon
        pages.create('dragon', '/pet/petworld/dragon/').extend({
            friends: true,
            prepareGaUrl: function() { return '/auth/Pet/dragon/' },
            prepareRouteParams: function() {
                var params = {pagename: 'dragon'};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            }
        });

        // !travel
        pages.create('travel', '/pet/petworld/agency/').extend({
            routeName: 'default',
            friends: false,
            prepareGaUrl: function() { return '/auth/Pet/travel/' }
        });

        /**
         * Ежедневная дуэль между пользователями
         */
        pages.create('battle', '/petHome/battle').extend({
            friends: false,
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            doOperationUrl: '/pet/weektop/doaction/',
            menuLink: $('#petTopNavigationContainer #petHomeTopIco'),
            routeName: 'default',
            bottomId: 'battleBottom'
        });
        // !event
        pages.create('event', '/pet/weektop/').extend({
            friends: false,
            hideFuckinOldNav: APP.data.seasonHomeEnabled,
            doOperationUrl: '/pet/weektop/doaction/',
            menuLink: $('#petTopNavigationContainer #petEvent'),
            routeName: 'event',
            bottomId: 'eventBottom',
            prepareGaUrl: function() { return '/auth/Pet/event/' },
            prepareRouteParams: function() {
                var params = {pagename: 'event'};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                if(controller.params.invitePet) {
                    params.invitePet = controller.params.invitePet;
                }
                if(controller.params.location) {
                    params.loc = controller.params.location;
                }
                if(controller.params.help) {
                    params.help = controller.params.help;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.petId) {
                    params.pet = controller.params.petId;
                }
                return params;
            }
        });

        // !minievent
        pages.create('minievent', '/pet/event/mini/render/').extend({
            friends: false,
            doOperationUrl: '/pet/weektop/doaction/',
            menuLink: $('#petTopNavigationContainer #petEvent'),
            routeName: 'event',
            bottomId: 'eventBottom',
            prepareGaUrl: function() { return '/auth/Pet/event/' },
            prepareRouteParams: function() {
                return {pagename: 'minievent'};
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.petId) {
                    params.pet = controller.params.petId;
                }
                return params;
            }
        });

        // !event_boss
        pages.create('event_boss', '/pet/event/boss/render/').extend({
            routeName: 'event_boss',
            friends: true,
            petBottomNav: true,
            menuLink: $('#petTopNavigationContainer #petEvent'),
            /* bottomId: 'eventBottom', */
            prepareGaUrl: function() { return '/auth/Pet/event/boss' }
        });

        // !event_star_shop
        pages.create('event_star_shop', '/pet/weektop/starShop/').extend({
            routeName: 'event_star_shop',
            friends: true,
            menuLink: $('#petTopNavigationContainer #petEvent'),
            prepareGaUrl: function() { return '/auth/Pet/event/starShop' }
        });


        // !event_funiture
       /* pages.create('event_furniture', '/pet/weektop/furnitureShop/').extend({
            routeName: 'event_furniture',
            friends: true,
            menuLink: $('#petTopNavigationContainer #petEvent'),
            prepareGaUrl: function() { return '/auth/Pet/event/furniture/'; }
        });
*/
        // !event_funiture
        pages.create('event_furniture', '/pet/weektop/furnitureShop/').extend({
            routeName: 'event_furniture',
            menuLink: $('#petTopNavigationContainer #petEvent'),
            prepareGaUrl: function() { return 'event/furnitureShop/'; }
        });

        // !yard
        pages.create('yard', '/pet/yard/').extend({
            routeName: 'yard',
            friends: true,
            prepareGaUrl: function() { return '/auth/Pet/yard/' },
            prepareRouteParams: function() {
                var params = {pagename: 'yard'};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            }
        });

        // !yard_japan
        pages.create('yard_japan', '/pet/yard/japan/').extend({
            routeName: 'yard_japan',
            friends: true,
            prepareGaUrl: function() { return '/auth/Pet/yard/japan/' },
            prepareRouteParams: function() {
                var params = {pagename: 'yard_japan'};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            },
            prepareUrlParams: function() {
                var params = {};
                if(controller.params.pet) {
                    params.pet = controller.params.pet;
                }
                return params;
            }
        });

        // !stars club gates
        pages.create('gates', '/pet/vip/gates/').extend({
            routeName: 'starsclub',
            friends: false,
            bottomId: 'bottomStarsclub',
            menuLink: $('#petTopNavigationContainer #petVip'),
            prepareGaUrl: function() { return '/auth/Pet/starsclub/gates/'; },
            prepareRouteParams: function() {
                var params = {pagename: 'gates'};
                return params;
            }
        });

        // !stars club alley
        pages.create('alley', '/pet/vip/alley/').extend({
            routeName: 'starsclub',
            doOperationUrl: '/pet/vip/doaction/',
            friends: false,
            bottomId: 'bottomStarsclub',
            menuLink: $('#petTopNavigationContainer #petVip'),
            prepareGaUrl: function() { return '/auth/Pet/starsclub/alley/'; },
            prepareRouteParams: function() {
                var params = {pagename: 'alley'};
                return params;
            }
        });

        // !stars club fashion school
        pages.create('fashionSchool', '/pet/vip/fashionSchool/').extend({
            routeName: 'starsclub',
            friends: false,
            bottomId: 'bottomStarsclub',
            menuLink: $('#petTopNavigationContainer #petVip'),
            prepareGaUrl: function() { return '/auth/Pet/starsclub/fashionSchool/'; },
            prepareRouteParams: function() {
                var params = {pagename: 'fashionSchool'};
                return params;
            }
        });

        pages.create('furnitureShop', '/pet/vip/furnitureShop/').extend({
            routeName: 'starsclub',
            friends: false,
            bottomId: 'bottomStarsclub',
            menuLink: $('#petTopNavigationContainer #petVip'),
            prepareGaUrl: function() { return '/auth/Pet/starsclub/furnitureShop/'; },
            prepareRouteParams: function() {
                var params = {pagename: 'furnitureShop'};
                return params;
            }
        });

        pages.create('servants', '/pet/vip/servants/').extend({
            routeName: 'starsclub',
            friends: false,
            bottomId: 'bottomStarsclub',
            menuLink: $('#petTopNavigationContainer #petVip'),
            prepareGaUrl: function() { return '/auth/Pet/starsclub/servants/'; },
            prepareRouteParams: function() {
                var params = {pagename: 'servants'};
                return params;
            }
        });

        // !craft
        pages.create('craft', '/pet/holiday/craftPage/').extend({
            routeName: 'default',
            friends: false,
            //bottomId: 'bottomOlympiad',
            prepareGaUrl: function() { return '/auth/Pet/craft/' }
        });

        // !pair
        pages.create('pair', '/pet/holiday/pair/index/').extend({
            routeName: 'default',
            friends: true,
            bottomId: 'pairBottom',
            prepareRouteParams: function() { return {petId: controller.params.petId || APP.currentPet.id} },
            prepareUrlParams: function() { return {pet: controller.params.petId || APP.currentPet.id} },
            prepareGaUrl: function() { return '/auth/Pet/pair/' }
        });

        // !bank
        pages.create('bank', '/pet/bank').extend({
            routeName: 'default',
            prepareGaUrl: function() { return '/auth/Pet/bank/' }
        });

        if(APP.dom.pagesWrap.size() && !APP.dom.pagesWrap.hasClass('disableAjax')) {
            pages.init();
        }
    });

    APP.pages = pages;
    APP.go = function(path) {
        setTimeout(function(){
            if (!Backbone.history.navigate(path, true)) {
                if (path.indexOf('/') != 0) path = '/pet/' + path;
                location.href = path;
            }
        }, 1);
    }
})(APP);


(function(APP) {
    APP.Pet = function(params) {
        APP.Pet.tmpId++;
        this.tmpId = 'app_pet_'+APP.Pet.tmpId;
        APP.pets[this.tmpId] = this;
        this.classId =  null;
        this.liveFn = [];
        this.dieFn = [];
        this.isLive = false;
        this.maxY = 70;
        this.x = 0;
        this.y = 0;
        this.actionProgress = false;
        this.imageUrl = null;
        this.imgDfd = $.Deferred();
        this.liveAlreadyStart = false;
        this.dfd = new $.Deferred();
        this.dfd.resolve();
        this.modules = [];
        if(params) {
            $.extend(this, params);
        }
    };

    APP.Pet.StopAction = function() {};

    APP.Pet.prototype = new APP.Base();

    APP.Pet.prototype.onRelease = function(fn) {
        $.when(this.dfd).done(fn);
        return this;
    };

    APP.Pet.prototype.lock = function() {
        this.dfd = new $.Deferred();
        return this;
    };

    APP.Pet.prototype.release = function() {
        this.dfd.resolve();
        return this;
    };

    APP.Pet.prototype.isLocked = function() {
        return !this.dfd.isResolved();
    };

    APP.Pet.prototype.initFlash = function(flashCont, petParams, layer, callback) {
        var T = this;
        if (flashCont && flashCont.readyD.isResolved()) {
            fn();
        }
        else {
            flashCont.ready(function() {
                fn();
            });
        }
        function fn() {
            T.petFlash = new APP.Flash.Pet($.extend({ url: T.imageUrl, jumpAnimation: false }, petParams));
            layer.add(T.petFlash);
            T.$image.hide();
            T.petFlash.bind('pet_img_loaded', function(e, data) {
                var petXY = T.petFlash.getXY();
                T.$block.css({ left: petXY.x + 'px', top: petXY.y-APP.data.petHeight[T.classId]+'px' });
                if ($.isFunction(callback)) callback();
            });
        }
        return this;
    };

    APP.Pet.prototype.init = function(modules) {
        var T = this;
        if(this.$block && this.$block.size()) {
            this.$wrapper = this.$block.parent();
        } else {
            if(!this.$wrapper) {
                throw new Error('APP.Pet.prototype.init: $wrapper not defined. Can\'t create $block.');
            }
            this.$block = $('<div>', {'class': 'petBlock'}).html('<div class="image"></div>').appendTo(this.$wrapper);
        }
        this.$block.click(function(e) { e.stopPropagation() });
        if(this.classId) {
            this.$block.addClass('class'+this.classId);
        }
        this.wrapperHeight = APP.flash.h || APP.data.pageHeight;
        this.wrapperWidth = this.$wrapper.width();
        this.$image = $('.image', this.$block);
        var $img = $('img', this.$image);
        this.imageUrl = $img.attr('src');
        this.width = this.$image.width();
        this.height = this.$image.height();

        var pos = this.$block.position();
        this.x = pos.left;
        this.y = this.wrapperHeight-this.height-pos.top;
        this.bind = $.proxy(this.$block.bind, this.$block);
        this.unbind = $.proxy(this.$block.unbind, this.$block);
        this.one = $.proxy(this.$block.one, this.$block);
        this.trigger = $.proxy(this.$block.trigger, this.$block);
        this.addClass = $.proxy(this.$block.addClass, this.$block);
        this.removeClass = $.proxy(this.$block.removeClass, this.$block);
        this.hasClass = $.proxy(this.$block.hasClass, this.$block);
        this.offset = $.proxy(this.$block.offset, this.$block);
        this.animate = $.proxy(this.$block.animate, this.$block);
        this.stop = $.proxy(this.$block.stop, this.$block);

        // добавляем модули
        if($.isArray(modules)) {
            for(var i = 0; i < modules.length; ++i) {
                this.extend(modules[i]);
            }
        }
        this._init();
        return this;
    };

    APP.Pet.prototype.extend = function(module) {
        $.extend(this, APP.Pet.module[module]);
        this.modules.push(module);
        return this;
    };

    APP.Pet.prototype.hasModule = function(module) {
        return $.inArray(module, this.modules) == -1 ? false : true;
    };

    APP.Pet.prototype.required = function(module) {
        if($.isArray(module)) {
            for(var i = 0; i < module.length; ++i) {
                this.extend(module[i]);
            }
        } else {
            if(!this.hasModule(module)) {
                this.extend(module);
            }
        }
        return this;
    };

    APP.Pet.prototype.place = function(x, y) {
        var T = this;
        this.$block.css({top: APP.flash.h-y-APP.data.petHeight[T.classId]+'px', left: x+'px'});
        this.x = x;
        this.y = y;

        if (this.petFlash) T.petFlash.setXY(x, APP.flash.h - y);
        return this;
    };

    APP.Pet.prototype.setImage = function(imageUrl) {
        var T = this;
        this.$image.empty();
        var $img = $('<img>');
        this.imageUrl = imageUrl;
        $img.bind('load', function() {
            T.width = this.width;
            T.height = this.height;
        });
        this.$image.append($img);
        $img.attr('src', imageUrl);

        return this;
    };

    APP.Pet.prototype.setImageByClass = function() {
        if(!this.classId) {
            throw new Error('APP.Pet.prototype.setImageByClass: classId not defined. Can\'t set default class image.');
        }
        this.imageUrl = staticDomain+'/images/pet/doggy/'+this.classId+'/basic.png';
        this.$image.empty().append($('<img>', {src: this.imageUrl}));
        this.$image.css('visible', 'hidden');
        this.height = this.$image.height();
        this.width = this.$image.width();
        return this;
    };

    APP.Pet.prototype.bindLive = function(liveFn) {
        this.liveFn.push(liveFn);
        return this;
    };

    APP.Pet.prototype.bindDie = function(dieFn) {
        this.dieFn.push(dieFn);
        return this;
    };

    APP.Pet.prototype.clearLive = function() {
        this.liveFn = [];
        this.dieFn = [];
        return this;
    };

    APP.Pet.prototype.live = function(delay) {
        var T = this;
        this.isLive = true;
        if(!this.liveFn.length) {
            return false;
        }
        delay = delay ? delay : randVal(12000, 35000);

        if(this.isLocked()) {
            this.onRelease(function() {
                T.live(500);
            });
            return;
        }

        this.liveTimer = setTimeout(function() {
            T.die();
            T.liveFn[randVal(0, T.liveFn.length-1)].call(T);
            T.live();
        }, delay);

        this.liveAlreadyStart = true;
        return this;
    };

    APP.Pet.prototype.liveDelay = function(delay, dfd) {
        var T = this;
        if(!this.isLive) {
            return;
        }
        clearTimeout(this.liveTimer);
        if(dfd) {
            dfd.done(function() {
                T.live(delay || randVal(12000, 35000));
            });
        } else {
            this.live(delay || randVal(12000, 35000));
        }
        return this;
    };

    APP.Pet.prototype.die = function() {
        clearTimeout(this.liveTimer);
        for(var i = 0; i < this.dieFn.length; ++i) {
            this.dieFn[i].call(this);
        }
        this.isLive = false;
        return this;
    };

    APP.Pet.prototype.prepareActionParams = function() { return {} };

    APP.Pet.prototype.action = function(operation, name) {
        if(!$.isPlainObject(operation)) {
            operation = {id: operation, name: name};
        }

        var T = this;

        try {
            this.trigger('action_start', operation);
        } catch(e) {
            if(e instanceof APP.Pet.StopAction) return this;
        }

        APP.doOperation(operation, this.prepareActionParams()).done(function(params) {
            T.die();
            T.trigger('action_finish', operation);
            T.onRelease(function() {
                T.live();
            });
        });

        return this;
    };

    APP.Pet.prototype.remove = function() {
        this.$block.remove();
        this.$block = null;
    };

    APP.Pet.prototype.hide = function() {
        this.$block.css('visibility', 'hidden');
        if(this.petFlash) this.petFlash.setVisible(false);
    };

    APP.Pet.prototype.show = function() {
        this.$block.css('visibility', 'visible');
        if(this.petFlash) this.petFlash.setVisible(true);
    };


    APP.Pet.tmpId = 0;
    APP.pets = {};
    APP.Pet.module = {};
    APP.Pet.phrases = [];
    APP.Pet.ideas = [];
    APP.Pet.actionUrl = '/pet/ajaxwide/doAction/';
})(APP);

(function(APP) {
    APP.refresh.handler(function(response) {
        if(typeof response.petmoney != 'undefined') {
            APP.dom.petMoneyVal.html(response.petmoney);
        }
    })
})(APP);

(function(APP) {

    var status = APP.petStatus = new APP.Base();

    status.init = function() {
        status.dropParamsFromPet = false;
        status.$block = $('#petStatus');
        status.skills = {
            $level: $("#petLevel .statusScaleWrap"),
            $health: $("#petHealth"),
            $happiness: $("#petHappy"),
            $satiety: $("#petSatiety"),
            $cleanness: $("#petClean")
        };

        status.skills.$level.click(function() {
            APP.pages.get('progress').open();
            return false;
        });

        $('.ttip[title]', status.$block).tooltip();

        status._init();
    };
})(APP);

APP.refresh.handler(function(response) {
    if(response.popups) {
        var popup;
        for(var i in response.popups) {
            popup = response.popups[i];
            APP.popup.show({
                content: popup.content,
                'class': popup['class'],
                title: popup.title
            });
        }
    }
}, false);

//Новая система завершения квестов
APP.refresh.handler(function(response) {
    if(response.completedQuests && response.completedQuests.length) {
        for (var i = 0; i < response.completedQuests.length; i++) {
            pet.quest.completedInfo(response.completedQuests[i]);
        }
    }
}, false);

(function(APP) {
    APP.StreetScrollPet = function() {}
    APP.StreetScrollPet.prototype = {
        jumpTo: function() {},
        getWidth: function() {},
        getHeight: function() {},
        getX: function() {},
        getY: function() {}
    };

    APP.StreetScroll = function(pet) {
        if(!(pet instanceof APP.StreetScrollPet)) {
            throw new Error('APP.StreetScroll: pet must be instance of APP.StreetScrollPet');
        }
        this.pet = pet;
        this.petWidth = 0;
        this.petHeight = 0;
        this.petPosX = 0;
        this.petPosY = 0;
        this.$wrap = null;
        this.wrapWidth = 0;
        this.wrapHeight = 0;
        this.wrapOffset = null;
        this.$container = null;
        this.$jumpArea = null;
        this.containerWidth = 0;
        this.minPadding = {
            left: 80,
            right: 20,
            bottom: 20,
            bottomMax: 40
        };
        this.scrolled = 0;
        this.step = 0;
        this.scrollArea = 180;
        this.scrollMax = 0;
        this.scrollSpeed = 600;
        this.$buttonPrev = null;
        this.$buttonNext = null;
    }
    APP.StreetScroll.prototype = {
        init: function() {
            var T = this;
            if(!this.$jumpArea) {
                this.$jumpArea = this.$container;
            }
            this.$jumpArea.unbind('click.streetScroll').bind('click.streetScroll', $.proxy(this.jumpClickHandler, this));
            this.wrapWidth = this.$wrap.width();
            this.wrapHeight = this.$wrap.height();
            this.wrapOffset = this.$wrap.offset();
            this.petWrapPosX = this.petPosX = this.pet.getX();
            this.petPosY = this.pet.getY();
            this.containerWidth = this.$container.width();
            this.scrollMax = this.containerWidth - this.wrapWidth;
            if(this.scrollMax < 0) {
                this.scrollMax = 0;
            }
            this.$buttonPrev.bind('click', function() {
                T.scroll(false, true);
            });
            this.$buttonNext.bind('click', function() {
                T.scroll(true, true);
            });
            this.updatePages();
        },
        update: function() {
            this.wrapWidth = this.$wrap.width();
            this.containerWidth = this.$container.width();
            this.scrollMax = this.containerWidth - this.wrapWidth;
        },
        jumpClickHandler: function(e) {
            this.petWrapPosX = e.pageX - Math.round(this.pet.getWidth()/2) - this.wrapOffset.left;
            this.petPosX = this.petWrapPosX + this.scrolled;
            if(this.petPosX < this.minPadding.left) {
                this.petWrapPosX = this.minPadding.left;
                this.petPosX = this.petWrapPosX + this.scrolled;
            } else if(this.wrapWidth - this.pet.getWidth() - this.petWrapPosX < this.minPadding.right) {
                this.petWrapPosX = this.wrapWidth - this.pet.getWidth() - this.minPadding.right;
                this.petPosX = this.petWrapPosX + this.scrolled;
            }

            this.petPosY = this.wrapOffset.top + this.wrapHeight - e.pageY;
            if(this.petPosY > this.minPadding.bottomMax) {
                this.petPosY = this.minPadding.bottomMax;
            } else if(this.petPosY < this.minPadding.bottom) {
                this.petPosY = this.minPadding.bottom;
            }
            this.pet.jumpTo(this.petPosX, this.petPosY);

            if(e.pageX - this.wrapOffset.left <= this.scrollArea) {
                this.scroll(false, false);
            }
            if(this.wrapWidth - this.pet.getWidth() - e.pageX + this.wrapOffset.left <= this.scrollArea) {
                this.scroll(true, false);
            }
        },
        jumpTo: function(x, y, callback) {
            this.petPosX = x;
            var wrapHalfWidth = Math.round(this.wrapWidth/2);
            this.petWrapPos = wrapHalfWidth - Math.round(this.pet.getWidth()/2);
            this.petPosY = y;

            if(this.petPosX < this.minPadding.left) {
                this.petPosX = this.petWrapPosX = this.minPadding.left;
            } else if(this.containerWidth - this.petPosX - this.pet.getWidth() < this.minPadding.right) {
                this.petPosX = this.containerWidth - this.pet.getWidth() - this.minPadding.right;
            }

            if(this.petPosY > this.minPadding.bottomMax) {
                this.petPosY = this.minPadding.bottomMax;
            } else if(this.petPosY < this.minPadding.bottom) {
                this.petPosY = this.minPadding.bottom;
            }

            this.pet.jumpTo(this.petPosX, this.petPosY);

            this.scrolled = this.petPosX - wrapHalfWidth;
            if(this.scrolled < 0) {
                this.scrolled = 0;
            } else if(this.scrolled > this.scrollMax) {
                this.scrolled = this.scrollMax;
            }
            this.updatePages();
            this.$container.animate({left: -this.scrolled+'px'}, this.scrollSpeed, callback);
        },
        scroll: function(next, forceJump, speed) {
            var T = this;
            if(next) {
                this.scrolled += this.step;
            } else {
                this.scrolled -= this.step;
            }
            if(this.scrolled < 0) {
                this.scrolled = 0;
            } else if(this.scrolled > this.scrollMax) {
                this.scrolled = this.scrollMax;
            }
            this.updatePages();
            this.$container.animate({left: -this.scrolled+'px'}, speed || this.scrollSpeed);
            if(forceJump) {
                this.pet.jumpTo(this.petWrapPosX+this.scrolled, this.petPosY);
            }
        },
        scrollTo: function(x, isCenter) {
            if(isCenter) {
                x = x-this.wrapWidth/2;
            }
            this.scrolled = Math.max(0, Math.min(x, this.scrollMax));
            this.updatePages();
            this.$container.css('left', -this.scrolled+'px');
        },
        scrollToAnimate: function(x, speed, isCenter) {
            if(isCenter) {
                x = x-this.wrapWidth/2;
            }
            this.scrolled = Math.max(0, Math.min(x, this.scrollMax));
            this.updatePages();
            this.$container.animate({left: -this.scrolled+'px'}, speed || this.scrollSpeed);
            this.pet.jumpTo(this.scrolled+this.wrapWidth/2, this.petPosY);
        },
        updatePages: function() {
            if(this.scrolled < this.scrollMax) {
                this.$buttonNext.show();
            } else {
                this.$buttonNext.hide();
            }
            if(this.scrolled > 0) {
                this.$buttonPrev.show();
            } else {
                this.$buttonPrev.hide();
            }
        }
    };
})(APP);

(function(APP) {
    APP.Friend = function(params) {
        if(params) {
            $.extend(this, params);
        }
    };

    APP.Friends = function(url) {
        this.url = url;
        this.completed = false;
        this.data = [];
        this.counDfd = new $.Deferred();
    };

    APP.Friends.prototype = {
        get: function(offset, limit, callback) {
            var T = this;
            if(offset+limit <= this.data.length) {
                callback(this.data.slice(offset, offset+limit));
            } else if(offset+limit < this.data.length) {
                callback(this.data.slice(offset, this.data.length));
            } else if(this.completed && offset == 0) {
                callback(this.data.slice(0, this.data.length));
            } else if(this.completed) {
                callback([]);
            } else {
                $.when(this.load(this.data.length, limit)).done(function() {
                    callback(T.data.slice(offset, offset+limit));
                });
            }
        },
        getAll: function(callback) {
            this.get(0, typeof this.count == 'undefined' ? 150 : this.count, callback);
        },
        load: function(offset, limit) {
            var T = this;

            if(this.ajax) {
                return this.ajax;
            }

            return this.ajax = $.get(this.url, {offset: offset, limit: limit+1}, function(response) {
                T.ajax = null;
                var data = typeof response == 'string' ? eval(response.replace(/\\/g, '\\\\')) : response;
                if(data.length < limit+1) {
                    T.completed = true;
                }
                var n = 0;
                $.each(data, function() {
                    if(this.pet_friend_count) {
                        T.count = this.pet_friend_count;
                        return true;
                    }
                    if(n++ >= limit+1) {
                        return false;
                    }
                    if(this.smallImage) {
                        var bad = this.smallImage.match(/vs58.net\/(?:\d+)\/user_(?:\d+)(\/\d+\/)/);
                        if(bad && typeof bad[1] != 'undefined') {
                            this.smallImage = this.smallImage.replace(bad[1], '/');
                        }
                    }
                    //if(this.user_pet_id) {
                    T.data.push(new APP.Friend(this));
                    //}
                });
                if(T.count) {
                    T.counDfd.resolve();
                }
            });
        },
        forceLoad: function(offset, limit, callback) {
            return $.get(this.url, {offset: offset, limit: limit}, function(response) {
                var data = typeof response == 'string' ? eval(response.replace(/\\/g, '\\\\')) : response,
                    friends = [],
                    n = 0;

                $.each(data, function() {
                    if(this.smallImage) {
                        var bad = this.smallImage.match(/vs58.net\/(?:\d+)\/user_(?:\d+)(\/\d+\/)/);
                        if(bad && typeof bad[1] != 'undefined') {
                            this.smallImage = this.smallImage.replace(bad[1], '/');
                        }
                    }

                    friends.push(new APP.Friend(this));
                });

                callback(friends);
            });
        },
        abort: function() {
            if(this.ajax) {
                this.ajax.abort();
                this.ajax = null;
            }
        },
        getRandom: function(count) {
            if(!this.data.length) {
                return undefined;
            }
            if(typeof count == 'undefined') return this.data[randVal(0, this.data.length-1)];

            var l = this.data.length, i, friend, result = [];
            for(i = 0; i < count; ++i) {
                friend = this.data[randVal(0, l-1)];
                if($.inArray(friend, result) == -1) result.push(friend);
            }

            return result;
        },
        random: function(count, callback) {
            this.get(0, 15, function(data) {
                var l = data.length, i, friend, result = [];

                for(i = 0; i < count; ++i) {
                    friend = data[randVal(0, l-1)];
                    if($.inArray(friend, result) == -1) result.push(friend);
                }

                callback(result);
            });
        }
    };

    APP.ready(function() {
        if(APP.data.seasonHomeEnabled){
            APP.seasonHomeBeauty = new APP.Friends(APP.data.urlFriendsSeasonHomeBeauty);
        } else {
            if(APP.data.countFriends  > 7){
                APP.userInt = new APP.Friends(APP.data.urlFriendsUserInt);
                APP.appInt = new APP.Friends(APP.data.urlFriendsAppInt);
            } else {
                APP.top = new APP.Friends(APP.data.urlTop);
            }
        }
        APP.friends = new APP.Friends(APP.data.urlFriends);
        APP.noPets = new APP.Friends(APP.data.urlNoPets);
    });

    APP.getAutoFriendsResource = function() {
        if(APP.data.seasonHomeEnabled){
            return APP.seasonHomeBeauty;
        }else{
            if(APP.data.countFriends <= 7)
                return APP.friends;
            else if($.cookie('pet_friendsPanel_sort') && $.cookie('pet_friendsPanel_sort') == 1)
                return APP.appInt;
            else if($.cookie('pet_friendsPanel_sort') && $.cookie('pet_friendsPanel_sort') == 2)
                return APP.friends;
            else
                return APP.userInt;
        }
    };
})(APP);


(function(APP) {
    var animation = APP.animation = new APP.Base(), currentPlayer;
    this.animationId = null;
    var $eventDiv = $('<div>');

    animation.pet = new APP.Pet();
    animation.getPetTop = function() { return 0 };
    animation.getPetLeft = function() { return 0 };
    animation.getPetClassId = function() { return APP.currentPet.classId };
    animation.getBabyClassId = function() { return typeof baby != 'undefined' ? baby.babyClass : animation.getPetClassId() };
    animation.getGuestPetClassId = function() { return APP.currentPet.classId };
    animation.currentName = null;

    APP.ready(function() {
        animation.trigger = $.proxy($eventDiv.trigger, $eventDiv);
        animation.bind = $.proxy($eventDiv.bind, $eventDiv);
        animation.one = $.proxy($eventDiv.one, $eventDiv);
        animation.unbind = $.proxy($eventDiv.unbind, $eventDiv);

        APP.pages.bind('close', function () {
            animation.finish();
        });
    });

    animation.config = {};
    animation.karma = [];

    animation.has = function(name) {
        return !(typeof animation.config[name] == 'undefined');
    };

    animation.start = function(name, config, callback, player, showInterface) {
        currentPlayer = player;
        if(typeof this.animationId != 'undefined' && this.animationId !== null) {
            currentPlayer.stopAnimation(this.animationId);
            this.animationId = null;
        }
        var items = [];
        currentPlayer = player;

        if($.isFunction(callback)) {
            animation.one('finish', callback);
        } else if($.isFunction(config) && !callback) {
            callback = config;
            animation.one('finish', callback);
            config = null;
        }

        if(!$.isPlainObject(config)) {
            if(!animation.config[name]) {
                if($.isFunction(callback)) {
                    animation.unbind('finish', callback);
                    callback();
                }
                return;
            }
            config = animation.config[name];
        }
        if (config.items) {
            var url, itemCfg;
            for (var i = 0; i < config.items.length; ++i) {
                itemCfg = config.items[i];
                url = itemCfg.url;
                if($.isFunction(url)) url = url();
                url = url.replace('%petClass%', animation.getPetClassId());
                url = url.replace('%guestPetClass%', animation.getGuestPetClassId());
                url = url.replace('%babyClass%', animation.getBabyClassId());
                if (url.indexOf(location.protocol+'//') == -1) {
                    url = staticDomain+"/app/pet/actions/" + url;
                }
                items.push({
                    url: url,
                    x: (itemCfg.pos == 'rel' ? animation.getPetLeft() : 0) + (itemCfg.x ? itemCfg.x : 0),
                    y: (itemCfg.pos == 'rel' ? animation.getPetTop() - 32 : 0) + (itemCfg.y ? itemCfg.y : 0),
                    params: $.isFunction(itemCfg.params) ? itemCfg.params() : itemCfg.params
                });
            }
        }
        animation.currentName = name;
        $('#petHome,#petSeasonHome').addClass('animation ' + name + (config.allowContainerScroll ? ' allowAnimationScroll' : ''));
        if(!showInterface && !config.isKarma) {
            if(APP.pages.current && APP.pages.current.name == 'home') {
                $('#homeInterface, .homeInterface').hide();
                $('#homeMap').hide();
                $('#petMoneyAndOptions').hide();
            } else {
                $('#petHome').hide();
                $('#petStatus').hide();
                $('#homeScrollingWrapper').hide();
            }
        } else {
            if (!config.isNotPageWrapClick) {
                APP.dom.pagesWrap.one('click', function() {
                    if (currentPlayer) currentPlayer.stopAnimation(this.animationId);
                });
            }
        }


        var operationTitle = '';
        if(APP.m.home &&  APP.m.home.home && APP.m.home.home.operations){
            var home = APP.m.home.home;
            for(var i in home.operations){
                for(var j in home.operations[i]){
                    if(home.operations[i][j]['name'] == name){
                        operationTitle = home.operations[i][j]['title'];
                        break;
                    }
                }
            }
        }
        config.frame = {
            needFrame:config.needFrame,
            animOffsetLeft:(APP.data.roomWidth - 800)/2,
            animOffsetTop:($('#petAreaWrap').height() - 400)/2,
            title:operationTitle,
            withoutFill: config.withoutFill
        };


        animation.trigger('start', {name: name});
        if(config.isKarma && typeof(config.offset == 'undefined'))
            config.offset = 0;
        this.animationId = currentPlayer.playAnimation(
            items,
            APP.animation.finish,
            config.music ? staticDomain+'/app/pet/actions/'+config.music : '',
            config.duration,
            config.jsCallback,
            (typeof config.stopOnClick != 'undefined' ? config.stopOnClick : true),
            (config.offset + (APP.data.roomWidth - 800)/2),
            false,
            config.frame
        );
    };

    animation.stopKarmaAnimation = function() {
        if(animation.currentName) {
            currentPlayer.stopAnimation(this.animationId);
            this.animationId = null;
            currentPlayer = null;
            animation.currentName = null;
        }
    };

    animation.stopAnimation = function() {
        if (currentPlayer) {
            currentPlayer.stopAnimation(this.animationId);
        }
    };

    animation.finish = function() {
        if(APP.pages.current && APP.pages.current.name == 'home') {
            $('#homeInterface, .homeInterface').show();
            $('#homeMap').show();
            $('#petMoneyAndOptions').show();
        } else {
            $('#petHome').show();
            $('#petStatus').show();
            $('#homeScrollingWrapper').show();
        }
        $('#petHome,#petSeasonHome').removeClass('animation '+animation.currentName);
        animation.trigger('finish', {name: animation.currentName});
        animation.currentName = null;
        currentPlayer = null;
        animation.animationId = null;
    };

    animation.stop = function() {
        if(!animation.currentName) return;

        var conf = animation.config[animation.currentName];

        if(conf.isKarma) animation.stopKarmaAnimation();
        else animation.finish();
    };

    animation.set = function(name, config) {
        animation.config[name] = config;
    };
})(APP);

(function() {
    APP.interfaceSoundInit = function(obj) {
        obj.mousedown(function() {
            APP.sounds.playSound('interface', 'button_click');
        }).mouseenter(function() {
            APP.sounds.playSound('interface', 'button_over');
        });
    };

    APP.ready(function() {
        APP.pages.bind("open", function(e, params) {
            APP.interfaceSoundInit($(".button, .tab, .closeRoom, .buttonNext, .buttonPrev", params.page.block));
        });
    });
})();

(function() {
    if(!window.pet) {
        window.pet = {};
    }
})();

/*надо, блин, уже выпилить все старые попапы (нашел openPetMoneyPopup - ещё работет на старом)*/
(function() {
    pet.popup = {
        init: function() {
            this.initFlag = true;
            this.isShow = false;
            this.prevDataPopup;
            this.currDataPopup;
            this.petPopup = $("#petPopup");
            this.content = $(".content", this.petPopup);
            if (typeof(this.onClose)=="undefined") {
                this.onClose = false;
            }
            this.lastClass = "";
            if (typeof(this.top)=='undefined') {
                this.top = "50%";
            }
            if (typeof(this.overlay)=="undefined") {
                this.overlay = false;
            }
            var closePopup =  $("#closePopup");
            closePopup.bind("click", pet.popup.close);
            APP.interfaceSoundInit(closePopup);
        },
        ajax: function (url, cssClass, params, callback, onOpen, onClose) {
            if (typeof(params)=="undefined") {
                params = {};
            }
            params.ajax = 1;
            $.post(url, params, function (resp) {
                pet.popup.data.unshift([resp,cssClass,onOpen, onClose]);
                pet.popup.show();
                if (typeof(callback)!="undefined") {
                    callback();
                }
            });
        },
        update: function(html, cssClass, callback) {
            //pet.popup.isShow = false;
            pet.popup.data.unshift([html, cssClass, callback]);
            //setTimeout(function() {
            pet.popup.show(true);
            //}, 15);
        },
        show: function(update) {
            if(!pet.popup.initFlag) {
                pet.popup.init();
            }
            if(pet.popup.data.length && (update || !pet.popup.isShow)) {
                pet.popup.content.html(pet.popup.data[0][0]);
                if(!pet.popup.isShow) {
                    APP.sounds.playSound('interface','window_open');
                    pet.popup.petPopup.show();
                }
                if(pet.popup.data[0][1]) {
                    pet.popup.petPopup.attr("class", pet.popup.data[0][1]);
                } else {
                    pet.popup.petPopup.removeAttr("class");
                }
                if($.isFunction(pet.popup.data[0][2])) {
                    pet.popup.petPopup.one('open', pet.popup.data[0][2]);
                }
                if($.isFunction(pet.popup.data[0][3])) {
                    pet.popup.petPopup.one('close', pet.popup.data[0][3]);
                }
                var popupH = pet.popup.petPopup.height();
                var top = (420 - popupH - 28) / 2;
                if(pet.popup.top == "scroll") {
                    top = $(window).scrollTop() + $(window).height()/2 - popupH / 3;
                    var animParam = {top: top + "px"};
                    top = $(window).scrollTop() + $(window).height()/2 - popupH / 2;
                } else {
                    var animParam = {top: top+30+"px"};
                }
                if(top < 50) {
                    top = 50;
                }
                var showSpeed = 250;
                if (typeof(pet.popup.speed)!="undefined") {
                    showSpeed = pet.popup.speed;
                }
                if(pet.popup.overlay) {
                    $("#popupOverlay").show();
                }
                pet.popup.petPopup.stop().trigger('prepare');
                if(!pet.popup.isShow) {
                    pet.popup.petPopup.css({top: -popupH+"px"});
                }
                pet.popup.petPopup.animate(animParam, showSpeed, function() {
                    if(!pet.popup.isShow) {
                        $(this).animate({top: top+"px"}, showSpeed/3);
                    }
                    pet.popup.isShow = true;
                    pet.popup.petPopup.trigger('open');
                    if(typeof(pet.popup.data[0]) != "undefined") {
                        pet.popup.lastClass = pet.popup.data[0][1];
                    }
                    if(pet.popup.currDataPopup) {
                        pet.popup.prevDataPopup = pet.popup.currDataPopup;
                    }
                    pet.popup.currDataPopup = pet.popup.data[0];
                    pet.popup.data.splice(0, 1);
                    pet.scrolled.init($(".scrolledBlock", pet.popup.petPopup));
                    $(".ttip", pet.popup.content).tooltip();
                    APP.interfaceSoundInit($(".button", pet.popup.content));
                });
            }
        },
        getCurrentClass: function () {
            if (!pet.popup.isShow) return '';
            if (typeof(pet.popup.petPopup)=="undefined") return '';
            return pet.popup.petPopup.attr('class');
        },
        close: function() {
            if(!pet.popup.initFlag) {
                pet.popup.init();
            }
            var hideSpeed = 100;
            if(pet.popup.top=="scroll") {
                hideSpeed = 100;
            }
            if (pet.popup.overlay) {
                $("#popupOverlay").hide();
            }
            if (pet.popup.isShow) {
                APP.sounds.playSound('interface','window_close');
            }
            pet.popup.petPopup.stop().animate({top: "+=50px"}, hideSpeed, function() {
                $(this).hide();
                pet.popup.isShow = false;
                if (pet.popup.onClose && $.isFunction(pet.popup.onClose)){
                    pet.popup.onClose();
                    pet.popup.onClose = false;
                }
                pet.popup.petPopup.trigger('close');
                if(!pet.popup.data.length && pet.popup.onCloseLast && $.isFunction(pet.popup.onCloseLast)) {
                    pet.popup.onCloseLast();
                }
                if(typeof(pet.popup.data[0]) != "undefined") {
                    if(pet.popup.lastClass != "notify") {
                        pet.popup.next();
                    } else {
                        pet.popup.closeAll(true);
                    }
                }
            });
        },
        prev: function() {
            if(pet.popup.prevDataPopup) {
                pet.popup.update(pet.popup.prevDataPopup[0], pet.popup.prevDataPopup[1], pet.popup.prevDataPopup[2]);
            }
        },
        next: function() {
            pet.popup.close();
            if(pet.popup.data.length) {
                setTimeout("pet.popup.show()", 100);
            }
        },
        closeAll: function(get) {
            var popupDataL = pet.popup.data.length;
            for(var i=0; i<popupDataL-1; i++) {
                if(typeof(pet.popup.data[i]) == "undefined") {
                    break;
                }
                if(pet.popup.data[i][1] == "notify") {
                    pet.popup.data.splice(i, 1);
                    i--;
                }
            }
            pet.popup.close();
        }
    };
    pet.popup.data = [];
})();

(function(APP) {
    APP.LongScrollItem = function() {}
    APP.LongScrollItem.prototype = {
        load: function() {
            var dfd = new $.Deferred();
            dfd.resolve();
            return dfd.promise();
        }
    };

    APP.LongScroll = function() {
        this.$wrapper = null;
        this.wrapperWidth = 0;
        this.$container = null;
        this.containerWidth = 0;
        this.scrolled = 0;
        this.step = 0;
        this.speed = 500;
        this.items = [];
        this.loaded = 0;
        this.loadPerTime = 0;
        this.$buttonPrev = null;
        this.$buttonNext = null;
    }
    APP.LongScroll.prototype = {
        addItem: function(item) {
            if(!(item instanceof APP.ScrollItem)) {
                throw new Error('APP.LongScroll: item must be instance of APP.LongScrollItem');
            }
            this.items.push(item);
        },
        init: function() {
            var T = this;
            this.wrapperWidth = this.$wrapper.width();
            this.$buttonNext.bind('click', function() {T.scroll(true)});
            this.$buttonPrev.bind('click', function() {T.scroll(false)});
            $.when(this.load(true)).done($.proxy(this.updatePagination, this));
        },
        scroll: function(next) {
            var T = this;
            if(next) {
                this.scrolled += this.step;
            } else {
                this.scrolled -= this.step;
            }

            if(this.scrolled < 0) {
                this.scrolled = 0;
            } else if(this.scrolled > this.maxScroll) {
                this.scrolled = this.maxScroll;
            }

            this.$container.animate({left: -this.scrolled+'px'}, this.speed, function() {
                // подгружаем, если скроллим вперед и осталась одна прокрутка до конца
                if(next && T.maxScroll-T.scrolled <= T.step*2 ) {
                    $.when(T.load()).done($.proxy(T.updatePagination, T));
                }
            });
            this.updatePagination();
        },
        load: function(first) {
            var T = this;
            var dfd = new $.Deferred();
            var justLoaded = 0;
            var loadNext = function() {
                if(justLoaded >= T.loadPerTime || T.loaded >= T.items.length) {
                    // если размер контейнера после загрузки меньше размера экрана, то догружаем еще
                    if(T.loaded < T.items.length && T.$container.width() - T.containerWidth < (first ? T.wrapWidth : T.step)) {
                        justLoaded = 0;
                        loadNext();
                        return false;
                    }
                    dfd.resolve();
                    return true;
                }
                justLoaded++;
                $.when(T.items[T.loaded++].load()).done(loadNext);
                return false;
            };
            loadNext();
            return dfd.promise();
        },
        updatePagination: function() {
            this.containerWidth = this.$container.width();
            this.maxScroll = this.containerWidth - this.wrapperWidth;
            if(this.maxScroll < 0) {
                this.maxScroll = 0;
            }
            if(this.scrolled < this.maxScroll) {
                this.$buttonNext.show();
            } else {
                this.$buttonNext.hide();
            }
            if(this.scrolled > 0) {
                this.$buttonPrev.show();
            } else {
                this.$buttonPrev.hide();
            }
        }
    };
})(APP);

(function(APP) {
    APP.BaseScroll = function() {
        this.$wrap = null;
        this.wrapWidth = 0;
        this.$container = null
        this.containerWidth = 0;
        this.step = 0;
        this.scrolled = 0;
        this.scrollMax = 0;
        this.scrollSpeed = 500;
        this.$buttonPrev = null;
        this.$buttonNext = null;
        this.buttonsDisable = false;
        this.scrollComplete = function() {};
    }
    APP.BaseScroll.prototype = {
        init: function() {
            var T = this;
            this.wrapWidth = this.$wrap.width();
            this.containerWidth = this.$container.outerWidth();
            this.scrollMax = this.containerWidth - this.wrapWidth;
            if(this.scrollMax < 0) {
                this.scrollMax = 0;
            }
            $(this.$buttonPrev).unbind('click.scroll').bind('click.scroll', function() {
                T.scroll(false);
                return false;
            });
            $(this.$buttonNext).unbind('click.scroll').bind('click.scroll', function() {
                T.scroll(true);
                return false;
            });
            APP.interfaceSoundInit($(this.$buttonPrev).add($(this.$buttonNext)));
            if(this.scrolled) {
                this.$container.css({left: -this.scrolled+'px'});
            }
            this.updatePagination();
        },
        scroll: function(next, noAnimation) {
            var T = this;
            if(next) {
                this.scrolled += this.step;
            } else {
                this.scrolled -= this.step;
            }
            if(this.scrolled < 0) {
                this.scrolled = 0;
            } else if(this.scrolled > this.scrollMax) {
                this.scrolled = this.scrollMax;
            }
            this.updatePagination();

            if (noAnimation) {
                this.$container.css({left: -this.scrolled+'px'});
                T.scrollComplete(T.scrolled/T.step);
                return true;
            }
            else {
                this.$container.animate({left: -this.scrolled+'px'}, this.scrollSpeed, function() {
                    T.scrollComplete(T.scrolled/T.step);
                    return true;
                });
            }

            if($.isFunction(this.onPageUpdate)) {
                this.onPageUpdate(Math.floor((this.scrolled+this.step)/this.step));
            }
        },
        scrollTo: function(step) {
            var T = this;
            this.scrolled = step*this.step;
            this.updatePagination();
            this.$container.animate({left: -this.scrolled+'px'}, this.scrollSpeed, function() {
                T.scrollComplete(step);
            });
        },
        scrollToEnd: function(speed) {
            this.scrolled = this.scrollMax;
            this.updatePagination();
            this.$container.animate({left: -this.scrolled+'px'}, speed || this.scrollSpeed);
        },
        updateElements: function(){
            var T = this;
            this.scrolled = 0;
            this.wrapWidth = this.$wrap.width();
            this.containerWidth = this.$container.outerWidth();
            this.scrollMax = this.containerWidth - this.wrapWidth;
            this.$container.animate({left: -this.scrolled+'px'}, this.scrollSpeed, function() {
                T.scrollComplete(T.scrolled/T.step);
                return true;
            });
            this.updatePagination();
        },
        updatePagination: function() {
            if(this.scrolled < this.scrollMax) {
                if(this.buttonsDisable)
                    $(this.$buttonNext).enable('click');
                else
                    $(this.$buttonNext).show();
            } else {
                if(this.buttonsDisable)
                    $(this.$buttonNext).disable('click');
                else
                    $(this.$buttonNext).hide();
            }
            if(this.scrolled > 0) {
                if(this.buttonsDisable)
                    $(this.$buttonPrev).enable('click');
                else
                    $(this.$buttonPrev).show();
            } else {
                if(this.buttonsDisable)
                    $(this.$buttonPrev).disable('click');
                else
                    $(this.$buttonPrev).hide();
            }
        }
    };

    APP.baseScroll = function(params) {
        var scroll = new APP.BaseScroll();
        $.extend(scroll, params);
        scroll.init();
        return scroll;
    };
})(APP);

APP = (function(app){
    app.waitLoader = {
        show: function(textBlockClass) {
            if (!this.loader || !this.loaderText) {
                this.loader = $('#petImageWaiting');
                this.loaderText = $('#petWaitText');
            }
            this.loader.removeClass('h');
            this.loaderText.children().addClass('h').filter('.'+(typeof textBlockClass != 'undefined' ? textBlockClass : 'default')).removeClass('h')
        },
        hide: function() {
            this.loader.addClass('h');
        }
    }

    return app;

})(APP);

(function() {
    window.notMoney = function(operationId) {
        $.post('/pet/ajaxwide/buymoney',{ajax:1},function (resp) {
            pet.popup.closeAll(true);
            pet.popup.data.push([resp, "wide petMoney noPetMoney", function() {
                $(".headerPopup", pet.popup.content).html(fsLang.get('pet_no_money'));
                $(".info", pet.popup.content).html('<p>' + fsLang.get('pet_get_money_info') + '</p>');
                $(".price", pet.popup.content).tooltip();
                $("li", pet.popup.content).click(function() {
                    pet.popup.close();
                    buyPetMoney(parseInt($(this).attr('rel')));
                });
            }]);
            pet.popup.show();
        });
    };

    var buyPetMoneyProcess = false;
    window.buyPetMoney = function(amountToBuy) {
        if(buyPetMoneyProcess) {
            return;
        }
        buyPetMoneyProcess = true;

        fs.buy({
            serviceId: 125,
            params: {petId: APP.myPet.id, amount: amountToBuy},
            callback: function(isBuy, isNotMoney, newBalance, additionalInfo){
                if (isBuy) {
                    var amount = additionalInfo.amount,
                        price = additionalInfo.price,
                        bonus = additionalInfo.bonus,
                        gift = additionalInfo.gift,
                        params = {};

                    addPetMoney(amount, true);
                    APP.sounds.playSound('interface','buy');
                    setTopCash(newBalance);

                    fs.notify(fsLang.get('pet_fants_buyed'), function(){
                        if(bonus && (APP.pages.current.name == "home" || APP.pages.current.name == "bank")) {
                            params.bonus = bonus;
                        }
                        if(gift && gift != "") {
                            pet.popup.data.push(['<h3 class="headerPopup">' + fsLang.get('pet_bonus_alert') + '</h3><div class="description"><p>' + fsLang.get('pet_bonus_fants_part1') + '</p><p>' + fsLang.get('pet_bonus_fants_part2', '{link}', '<a href="/pet/' + APP.currentPet.id + '/furniture/" onclick="APP.go(\'' + APP.currentPet.id + '/furniture/\'); return false;">', '{/link}', '</a>') + '</p></div>', "bonus"]);
                            pet.popup.show();
                        }
                        APP.trigger("buyMoneyComplete", params);
                    });
                } else if (isNotMoney != true) {
                    fs.notify(fsLang.get('error_try'));
                    APP.trigger("buyMoneyComplete");
                }
                buyPetMoneyProcess = false;
            }
        });
    };

    window.addPetMoney = function(add, nosound) {
        if(!window.currentPetMoney) return;
        if (!nosound) APP.sounds.playSound('interface','fants_add');
        currentPetMoney = 0 + currentPetMoney + add;
        currentPetMoney = parseInt(currentPetMoney);
        APP.dom.petMoneyVal.html(currentPetMoney);
        if (currentPetMoney > 70) {
            $("#addPetMoney").add($("#freePetMoney")).hide();
        }
    };
    window.setPetMoney = function(value, nosound) {
        if (!nosound) APP.sounds.playSound('interface','fants_add');
        currentPetMoney = value;
        APP.dom.petMoneyVal.html(currentPetMoney);
        if (currentPetMoney > 70) {
            $("#addPetMoney").add($("#freePetMoney")).hide();
        }
    };

    window.buyNotEnoughFm = function(id, serviceId, onClose) {
        var params = id+';'+APP.currentPet.id;
        popup.notEnoughMoney(serviceId, params, 1, 1, onClose);
    };

    window.pageScrollAnimate = function(top) {
        if($.browser.safari) {
            $("body").animate({scrollTop: top}, 750);
        } else {
            $("html").animate({scrollTop: top}, 750);
        }
    };

    pet.scrolled = {
        init: function(obj) {
            if(!obj[0]) {
                return;
            }
            this.scrolledBlock = obj;
            this.scrollBlock = $(".scroll", obj);
            this.content = $(".scrolledContent", obj);
            this.visHeight = 294;
            this.contentHeight = this.content[0].scrollHeight;
            if(pet.scrolled.contentHeight <= pet.scrolled.visHeight) {
                pet.scrolled.scrollBlock.hide();
                return;
            }
            pet.scrolled.scrollBlock.show();
            this.slider = $(".slider", obj);
            this.sliderS = this.slider[0].style;
            this.up = $(".up", obj);
            this.down = $(".down", obj);
            this.track = $(".track", obj);
            this.trackHeight = 246 - 26 - 12;
            this.k = (this.contentHeight - this.visHeight) / this.trackHeight;
            this.md = 0;
            this.timeout;
            this.top = 0;
            this.content.scroll(function() {
                if(pet.scrolled.md === 0) {
                    pet.scrolled.top = this.scrollTop;
                    pet.scrolled.sliderPos();
                }
            }).scrollTop(0);
            this.slider.bind("mousedown", function(e) {
                var startY = fs.mouseY;
                var scrollY = $(this).position().top;
                var lastScrollP = -1;
                pet.scrolled.md = 1;
                $('#petPage').mousemove(function(e) {
                    var scrollP = scrollY + fs.mouseY - startY;
                    if(scrollP != lastScrollP) {
                        pet.scrolled.top = pet.scrolled.k * scrollP;
                        pet.scrolled.scrollingContent();
                        pet.scrolled.sliderPos();
                        lastScrollP = scrollP;
                    }
                }).one("mouseup", function() {
                    pet.scrolled.md = 0;
                    $(this).unbind("mousemove");
                    // enable text selection
                    document.onselectstart = function() {
                        return true;
                    };
                });
                // disable text selection
                if(e.preventDefault) {
                    e.preventDefault();
                }
                document.onselectstart = function() {
                    return false;
                };
            });
            this.up.click(function() {
                pet.scrolled.top -= 75;
                pet.scrolled.scrollingContent();
            });
            this.down.click(function() {
                pet.scrolled.top += 75;
                pet.scrolled.scrollingContent();
            });
            this.track.click(function(e) {
                pet.scrolled.top = pet.scrolled.k * (fs.mouseY - $(this).offset().top - 13);
                pet.scrolled.scrollingContent();
            });
        },
        sliderPos: function() {
            pet.scrolled.sliderS.top = pet.scrolled.top/pet.scrolled.k + "px";
        },
        scrollingContent: function() {
            if(pet.scrolled.top < 0) {
                pet.scrolled.top = 0;
            } else if(pet.scrolled.top > (this.contentHeight - this.visHeight)) {
                pet.scrolled.top = this.contentHeight - this.visHeight;
            }
            clearTimeout(pet.scrolled.timeout);
            pet.scrolled.timeout = setTimeout(function() {
                pet.scrolled.content.stop().animate({scrollTop: pet.scrolled.top + "px"}, 200);
            }, 25);
        }
    };

    window.openPetMoneyPopup = function() {
        if(pet.popup.getCurrentClass()!='wide petMoney') {
            $.post('/pet/ajaxwide/buymoney',{ajax:1},function (resp) {
                pet.popup.closeAll(true);
                pet.popup.data.push([resp, "wide petMoney", function() {
                    $(".price", pet.popup.content).tooltip();
                    $("li", pet.popup.content).click(function() {
                        pet.popup.close();
                        buyPetMoney(parseInt($(this).attr('rel')));
                    });
                }]);
                pet.popup.show();
            });
        } else {
            pet.popup.close();
        }
    };
    window.openFmPopup = function(){
        fs.buy({serviceId: 15, params: { type: 0 },callback: function(isBuy, isNotMoney, newBalance, additionalInfo){ } });
    };

    window.getBonus = function() {
        $.get("/pet/invite/getReferral", {ajax:true}, function(data) {
            popup.simple(data, {title:fsLang.get('community_invite_friends_title'), width:700});// TODO: fslang - use own text
        });
    };

    APP.ready(function() {
        $("#petAppGamesMapLink").click(function() {
            if(pet.petHome){
                showAppGames();
            } else {
                document.location.href = '/pet/?showPetAppGamesMapLink=1';
            }
            return false;
        });
        $("#petMoneyValue").unbind('click').bind("click", openPetMoneyPopup);
        $("#fmInfo").unbind('click').bind("click", openFmPopup);
        $("#freePetMoney").bind('click', function (e) {
            getFreePetMoney();
            e.stopPropagation();
        });

        if(APP.data.noUser) {
            $(".noUser").unbind("click").removeAttr("onclick").click(function() {
                popup.simple('<p>' + fsLang.get('pet_limit_info') + '</p><a style="display:block; margin:0 auto 10px" href="/start/userpet/" class="button">' + fsLang.get('get') + '</a>', {title: fsLang.get('pet_limit_info_title'), width: 450});
                return false;
            });
        }
    });

    window.getNextNotify = function(lastType, lastSubtype) {
        if(!pet.popup.content.hasClass("preload")) {
            pet.popup.content.addClass("preload");
            _ajax.get('/pet/notification/getNextNotify/', {'type':lastType, 'subtype':lastSubtype, from: 1}, function(html, status, data) {
                pet.popup.content.removeClass("preload");
                if (data.status=='nomore' || data.status=='error' || typeof(html)=="undefined"){
                    pet.popup.close();
                } else {
                    pet.popup.update(html, data.cssClass);
                }
            });
        }
    };
    window.getNextNotifyNew = function(lastType, lastSubtype) {
        _ajax.get('/pet/notification/getNextNotify/', {'type':lastType, 'subtype':lastSubtype, from: 2}, function(html, status, data) {
            APP.popup.hide();
            if (data.status=='nomore' || data.status=='error' || typeof(html)=="undefined"){

            } else {
                APP.popup.show(html, data.cssClass);
            }
        });
    };
})();

(function() {
    var currHash,
        iframe;

    function getHash() {
        if(iframe) {
            return iframe.document.location.hash.replace('#', '');
        }
        return document.location.hash.replace('#', '');
    }

    APP.listenHash = function(handler) {
        if(!$.isFunction(handler)) {
            return;
        }

        if ($.browser.msie && $.browser.version < 8) {
            iframe = $('<iframe>', {'src': 'about:blank'}).hide().appendTo($(document.body))[0];
            iframe.document.location.hash = '';
        }

        var test = function(disableTimer) {
            var hash = getHash();
            if(hash != currHash) {
                handler(hash);
                currHash = hash;
            }
            if(!disableTimer) {
                setTimeout(test, 50);
            }
        };
        var doc_mode = document.documentMode
        if('onhashchange' in window && (typeof doc_mode == 'undefined' || doc_mode > 7)) {
            window.onhashchange = function() {test(false)};
        } else {
            setTimeout(test, 50); // не interval, дабы self.exec не выполнялся больше интервала
        }
        test();
    };
})();

(function() {
    /**
     * data = {
     *  'class': '...', - класс для выпадающей иконки
     *  imgSrc:  '...', - url картинки, если не используется class
     *  $img: $(...) - picture
     *  $target: $(...), - объект, к которому полетит иконка
     *  value: 12345 - значение для paramsUp,
     *  timeDown: 12345 - время падения, мсек
     * }
     * _____________________________________________________
     *
     * Для выброса параметров из пета
     *
     * data = {
     *  fromPet: true,
     *  ...
     * }
     *
     *
     * Для выброса из заданного объекта
     *
     * data = {
     *  $from: $(...), - объект
     *  $wrapper: $(...) - блок, в котором будут летать параметры, настоятельно рекомендуется, чтобы $from находился непосредственно во $wrap
     *  ...
     * }
     *
     *
     * Для выброса с потолка
     *
     * data = {
     *  $wrapper: $(...) - блок, в котором будут летать параметры
     *  ...
     * }
     *
     */

    APP.dropParam = function(data, i) {
        var defTime = 6000;
        if(data.fromPet) {
            var
                pet = data.fromPet,
                timeDown = data.timeDown || 700,
                x = pet.x+pet.width/2 + ((i % 2 == 0 ? 1 : -1) * randVal(100, 190)),
                y = pet.wrapperHeight - randVal(data.icoMinY || 90, data.icoMaxY || 150),
                maxY = pet.wrapperHeight - pet.y - randVal(80, 110),
                $ico;

            if(data['class']) {
                $ico = $('<div>', {'class': 'paramsVisual ico '+data['class']});
            } else if(data.imgSrc) {
                $ico = $('<img>', {'class': 'paramsVisual', src: data.imgSrc});
            } else if(data.$img) {
                 $ico = data.$img.addClass('paramsVisual');
             } else {
                return;
            }

            $ico
                .appendTo(pet.$wrapper)
                .css({
                    left: pet.x+pet.width/2+'px',
                    top: pet.wrapperHeight-pet.y-pet.height/2+'px'
                })
                .animate({top: maxY+'px'}, {duration: 200, easing: 'easeOutCubic'})
                .animate({top: y+'px'}, {duration: 500, easing: 'easeOutBounce'})
                .animate({left: x+'px'}, {duration: timeDown, queue: false});

        } else if(data.$from) {
            var
                timeDown = data.timeDown || 800,
                fromPos = data.$from.position(),
                fromWidth = data.$from.width(),
                fromHeight = data.$from.height(),
                wrapperHeight = APP.data.pageHeight,
                x = fromPos.left+fromWidth/2 + ((i % 2 == 0 ? 1 : -1) * randVal(100, 190)),
                y = wrapperHeight - randVal(data.icoMinY || 90, data.icoMaxY || 150),
                maxY = fromPos.top + fromHeight - randVal(80, 110),
                $ico;
            if(data['class']) {
                $ico = $('<div>', {'class': 'paramsVisual ico '+data['class']});
            } else if(data.imgSrc) {
                $ico = $('<img>', {'class': 'paramsVisual', src: data.imgSrc});
            } else if(data.$img) {
                 $ico = data.$img.addClass('paramsVisual');
             } else {
                return;
            }

            $ico
                .appendTo(data.$wrapper)
                .css({
                    left: fromPos.left+fromWidth/2+'px',
                    top: fromPos.top+fromHeight/2+'px'
                })
                .animate({top: maxY+'px'}, {duration: 200, easing: 'easeOutCubic'})
                .animate({top: y+'px'}, {duration: 500, easing: 'easeOutBounce'})
                .animate({left: x+'px'}, {duration: timeDown, queue: false});
        } else if(data.fromX && data.fromY) {
            var
                timeDown = data.timeDown || 800,
                wrapperHeight = APP.data.pageHeight,
                x = data.fromX + ((i % 2 == 0 ? 1 : -1) * randVal(100, 190)),
                y = wrapperHeight - randVal(data.icoMinY || 90, data.icoMaxY || 150),
                maxY = data.fromY - randVal(80, 110),
                $ico;
            if(data['class']) {
                $ico = $('<div>', {'class': 'paramsVisual ico '+data['class']});
            } else if(data.imgSrc) {
                $ico = $('<img>', {'class': 'paramsVisual', src: data.imgSrc});
            } else if(data.$img) {
                 $ico = data.$img.addClass('paramsVisual');
             } else {
                return;
            }

            $ico
                .appendTo(data.$wrapper)
                .css({
                    left: data.fromX+'px',
                    top: data.fromY+'px'
                })
                .animate({top: maxY+'px'}, {duration: 200, easing: 'easeOutCubic'})
                .animate({top: y+'px'}, {duration: 500, easing: 'easeOutBounce'})
                .animate({left: x+'px'}, {duration: timeDown, queue: false});

        } else {
            var timeDown = data.timeDown || 1000,
                $ico;

            if(data['class']) {
                $ico = $('<div>', {'class': 'paramsVisual ico '+data['class']});
            } else if(data.imgSrc) {
                $ico = $('<img>', {'class': 'paramsVisual', src: data.imgSrc});
            } else if(data.$img) {
                 $ico = data.$img.addClass('paramsVisual');
             } else {
                return;
            }

            var left = data.left || 0;

            $ico
                .appendTo(data.$wrapper)
                .css({
                    left: randVal(left, left+APP.data.pageWidth)+'px',
                    top: 0
                })
                .animate({top: APP.data.pageHeight - randVal(data.icoMinY || 90, data.icoMaxY || 180)+'px'}, {duration: timeDown, easing: 'easeOutBounce', queue: false})
                .animate({left: randVal(left+160, left+APP.data.pageWidth-200)+'px'}, timeDown);
        }

        var leaveTimer = 0;
        if(data['click']) {
            $ico.click(data['click'])
                .css('cursor', 'pointer');
        }
        else {
            $ico
                .bind('mouseenter', function(e) {
                    e.stopPropagation();
                    clearTimeout(timer);clearTimeout(leaveTimer);
                    leaveTimer = setTimeout(function () { leave(); },100);
                });
        }

        function leave() {
            var $target = $.isFunction(data.$target) ? data.$target() : $(data.$target);

            if(!$target || ($target && ($target.is(':hidden') || !$target[0]))) {
                $ico.stop(true).fadeOut(700, function() {
                    if($.isFunction(data.beforeLeave)) {
                        data.beforeLeave();
                    }
                    if($.isFunction(data.callback)) {
                        data.callback();
                    }
                    $ico.remove();
                });
                return true;
            }

            var targetOffset = $target.offset(),
                wrapperOffset = (data.fromPet ? data.fromPet.$wrapper : data.$wrapper).offset(),
                x = targetOffset.left - wrapperOffset.left,
                y = targetOffset.top - wrapperOffset.top;


            if($.isFunction(data.beforeLeave)) {
                data.beforeLeave();
            }

            $ico.stop(true).animate({left: x+'px', top: y+'px'}, 700, function() {
                if($.isFunction(data.callback)) {
                    data.callback();
                }
                var val = data.value;
                if(val) {
                    paramUp(targetOffset.left + $target.width()/2, targetOffset.top, val);
                }
                $ico.remove();
            });
        };

        var timer = setTimeout(leave, (data.time ? data.time : defTime) + timeDown + i*400);
    };
})();

(function() {
    var game = APP.game = new APP.Base(),
        $eventDiv = $('<div>'),
        currentConfig;

    game.getPetClassId = function() { return APP.currentPet.classId };
    game.prepareParams = function() { return {} };

    APP.ready(function() {
        game.trigger = $.proxy($eventDiv.trigger, $eventDiv);
        game.bind = $.proxy($eventDiv.bind, $eventDiv);
        game.one = $.proxy($eventDiv.one, $eventDiv);
        game.unbind = $.proxy($eventDiv.unbind, $eventDiv);
    });

    game.config = {
        zuma: { swf: staticDomain+'/app/pet/swf/zuma/zuma_game.swf', id: 773, params: { gameDir: staticDomain+'/app/pet/swf/zuma/' } },
        zuma_new: { swf: staticDomain+'/app/pet/swf/zuma_new/zuma_game.swf', id: 773, params: { gameDir: staticDomain+'/app/pet/swf/zuma_new/' } }
    };

    game.has = function(name) {
        return !!game.config[name];
    };

    game.set = function(name, config) {
        game.config[name] = config;
    };

    game.start = function(name, config) {
        if(!$.isPlainObject(config)) {
            if(!game.config[name]) return;
            config = game.config[name];
        }
        $('#petAreaWrap.page_home').width(960);
        config.name = name;
        currentConfig = config;

        var $petHome = $('#petHome').addClass('flashGame');

        var params = {
            petId: game.getPetClassId()
        };
        if($.isPlainObject(config.params)) {
            $.extend(params, config.params);
        } else if($.isFunction(config.params)) {
            $.extend(params, config.params());
        }
        $.extend(params, game.prepareParams());
        $('#flashGameSwf').flash({
            swf: config.swf,
            width: 960,//APP.data.pageWidth+2,
            height:400,
            hasVersion: 10,
            expressInstaller: staticDomain+'/swf/expressInstall.swf',
            allowScriptAccess: 'always',
            wmode: 'window',
            menu: false,
            flashvars: params
        });
        APP.toggleHeight(400);
        $('#flPetHome').css({visibility:'hidden'});

        window.winFlashGame = game.win;
        window.gameLoser = game.fail;
        window.closeFlashGame = close;

        game.trigger('start', {name: name});
        game.trigger('finish', {name: name});
    },

        game.win = function(ball) {
            APP.toggleHeight(400);
            if(!currentConfig) {
                return false;
            }
            if (typeof ball != 'undefined' && ball.toString && ball.toString() == 'NaN') {
                ball = undefined;
            }

            if(currentConfig.id) {
                var params = {
                    ajax: true,
                    operationId: currentConfig.id,
                    petinfo: 1,
                    json: true
                };
                if (typeof ball != 'undefined') {
                    params.ball = ball;
                }
                $.extend(params, game.prepareParams());

                _ajax.post(APP.Pet.actionUrl, params, function(html, status, response) {
                    close();
                    game.trigger('win', {name: currentConfig.name, ball: ball});
                    game.trigger('finish', {name: currentConfig.name});
                    currentConfig = null;
                    APP.refresh.exec(response);
                });
            } else {
                close();
                game.trigger('win', {name: currentConfig.name});
                game.trigger('finish', {name: currentConfig.name});
                currentConfig = null;
            }
        };

    game.fail = function() {
        APP.toggleHeight(400);
        if(!currentConfig) {
            return false;
        }
        close();
        game.trigger('fail', {name: currentConfig.name});
        game.trigger('finish', {name: currentConfig.name});
        currentConfig = null;
    };

    function close() {
        $('#petAreaWrap.page_home').width('auto');
        $('#petHome').removeClass('flashGame');
        $('#flashGameSwf').empty();
        $('#flPetHome').css({visibility:'visible'});
    }
})();

(function() {
    var id = 0;

    APP.flashText = function(text, replaceElementId, newObjectId, additionalParams) {
        swfobject.embedSWF(
            staticDomain+'/app/pet/swf/font/font.swf',
            replaceElementId,
            '100%', '50',
            '10.0.0',
            staticDomain+'/swf/expressInstall.swf',
            $.extend({text: text}, additionalParams),
            {
                menu: 'false',
                wmode: 'transparent',
                allowScriptAccess:'always',
                allowNetworking:'all'
            },
            {
                id: newObjectId || 'fontText'+(++id)
            }
        );
    };
})();

(function() {
    APP.Popup = function() {
        var T = this;

        this.popupsData = [];
        this.isOpen = false;

        var $trigger = $('<div>');
        this.one = $.proxy($trigger.one, $trigger);
        this.bind = $.proxy($trigger.bind, $trigger);
        this.unbind = $.proxy($trigger.unbind, $trigger);
        this.trigger = $.proxy($trigger.trigger, $trigger);

        this._show = function() { clog('Не определена функция _show объекта APP.Popup') };
        this._hide = function() { clog('Не определена функция _hide объекта APP.Popup') };

        APP.pages.ready(function() { this.bind('close', $.proxy(T.hideAll, T)) });
    };

    APP.Popup.prototype = {
        push: function(data, cssClass) {
            var p = {};
            if($.isPlainObject(data)) {
                p.content = data.content || data.data;
                p['class'] = data['class'] || data.cssClass || false;
                p.title = data.title;
                if($.isFunction(data.beforeShow)) p.beforeShow = data.beforeShow;
                if($.isFunction(data.onShow)) p.onShow = data.onShow;
                if($.isFunction(data.onHide)) p.onHide = data.onHide;
            } else {
                p.content = data;
                p['class'] = cssClass;
            }
            this.popupsData.push(p);
        },
        show: function(data, cssClass) {
            var T = this,
                dfd = new $.Deferred();

            if(typeof data == 'undefined') {
                data = this.popupsData.shift();
                if(!data) {
                    dfd.reject();
                    return dfd.promise();
                }
            }

            APP.ui.exec(function() {
                T._show(data, cssClass, function() {
                    if($.isFunction(data.beforeShow)) {
                        data.beforeShow();
                    }

                    T.trigger('beforeShow');
                }, function() {
                    T.isOpen = true;

                    if($.isFunction(data.onShow)) {
                        data.onShow();
                    }

                    dfd.resolve();
                    T.trigger('show');

                    if($.isFunction(data.onHide)) {
                        T.one('hide', data.onHide);
                    }
                });
            }, data.priority);

            $(window).bind('keyup', keyupHandler);

            return dfd.promise();
        },
        hide: function(callback) {
            var T = this,
                dfd = new $.Deferred();


            if(!this.isOpen) {
                dfd.reject();
                return dfd.promise();
            }

            this.trigger('beforeHide');

            this._hide(function() {
                T.isOpen = false;

                if($.isFunction(callback)) {
                    callback();
                };

                dfd.resolve();
                T.trigger('hide');

                APP.ui.release();

                if(T.popupsData.length) {
                    T.show();
                }
            });

            $(window).unbind('keyup', keyupHandler);

            return dfd.promise();
        },
        hideAll: function() {
            var T = this;

            this.hide().done(function() {
                T.popupsData = [];
            });
        }
    };

    function keyupHandler(e) {
        if(e.keyCode==27) {
            popup.hide();
        }
    }
})();

(function() {
    var popup = APP.popup = new APP.Popup,
        $popup,
        $content,
        $titleWrap,
        $petAreaWrap,
        petAreaWrapTop,
        petAreaWrapHeight;

    popup.hide = function(callback) {
        return APP.Popup.prototype.hide.call(popup, callback);
    };

    popup._show = function(data, cssClass, onBeforeShow, callback) {
        $popup || init();

        var content, position,overlay;

        if($.isPlainObject(data)) {
            content = data.content || data.data;
            cssClass = data['class'] || data.cssClass || false;
            position = data.position || false;
            overlay = data.overlay || false;
        } else {
            content = data;
        }

        if(overlay){
            var popupOverlay = $('#popupOverlay');
            popupOverlay.height($('body').height()).show();
            popup.one('beforeHide', function() {
                popupOverlay.hide();
            });
            popupOverlay.one('click',popup.hide);
        }

        $content.empty();
        $titleWrap.empty();
        $popup.removeAttr('class');
        $content.append(content);
        $('.ttip[title]', $content).tooltip();

        if(cssClass) {
            $popup.addClass(cssClass);
        }

        if(data.title) {
            popup.title(data.title, data.titleParams);
        }

        if($.isFunction(onBeforeShow)) {
            onBeforeShow();
        }

        var popupHeight = $popup.outerHeight(), top;

        switch(position){
            case 'windowCenter':{
                top = $(window).scrollTop() - popupHeight/2 + $(window).height()/2;
                break;
            }
            default:{
                top = Math.max(100, petAreaWrapTop+petAreaWrapHeight/2-popupHeight/2);
                break;
            }
        }

        $popup
            .css('top', -popupHeight+'px')
            .fadeIn(100)
            .animate({top: top+50+'px'}, {duration: 270})
            .animate({top: top+'px'}, {duration: 150, complete: callback});

        if(data.title && ($titleWrap.outerWidth() / data.title.length < 26)) {
            $titleWrap.addClass('popupFlashTitleWrap_small');
        } else {
            $titleWrap.removeClass('popupFlashTitleWrap_small');
        }

    };

    popup._hide = function(callback) {
        $popup.animate({top: '+=200px'}, {duration: 200, queue: false, complete: callback}).fadeOut(200);
    };

    popup.title =  function(text, params) {
        $titleWrap.append(text.toUpperCase());
    };

    popup.confirm = function(data) {
        var message = data.message,
            callbackYes = data.callbackYes,
            callbackNo = data.callbackNo,
            customButtons = data.customButtons,
            callbackCancel = data.callbackCancel,
            $btns = $("<div>", {"class": "popupBtnGroup"}),
            $yes = $("<div>", {"class": "button yes", text: fsLang.get('yes')}).css({'margin-right': 5}).appendTo($btns),
            $no = $("<div>", {"class": "button impButton no", text: fsLang.get('no')}).appendTo($btns),
            $customButton = '',
            $confirmContent = $("<div>").append(message).append($btns);


        $yes.click(function() {
            if($.isFunction(callbackYes)) {
                popup.hide();
                callbackYes();
            }
            popup.hide();
        });
        $no.click(function() {
            if($.isFunction(callbackNo)) {
                popup.hide();
                callbackNo();
            }
            popup.hide();
        });

        if(customButtons && customButtons.length){
            for(var i = 0,l = customButtons.length;i<l;i+=1){
                $customButton = $('<div />',{'class':'button ' + customButtons[i]['class'],text:customButtons[i]['text']}).appendTo($btns).click(customButtons[i]['click']);
            }
        }

        popup.show({title: 'Подтверждение', content: $confirmContent, position: 'windowCenter'});
    };

    popup.ajax = function(url, params, popupData) {
        popupData = popupData || {};
        _ajax.get(url, params, function(html) {
            $.extend(popupData, {data: html});
            popup.show(popupData);
        });
    }

    function init() {
        $petAreaWrap = $('#petAreaWrap');
        petAreaWrapTop = $('#petAreaWrap').length ? $petAreaWrap.offset().top : 200;
        petAreaWrapHeight = $petAreaWrap.height();
        $('#container-wrap').append('<div id="popup">'+
        '<div class="popupInner">'+
        '<div class="popupBorder">'+
        '<div class="popupFlashTitleWrap"></div>'+
        '<div class="popupClose"></div>'+
        '<div class="popupContent"></div>'+
        '</div>'+
        '</div>'+
        '</div>');
        $popup = $('#popup');
        $content = $('.popupContent', $popup);
        $titleWrap = $('.popupFlashTitleWrap', $popup);
        $('.popupClose', $popup).click($.proxy(popup.hide, popup));
    }

    APP.ready(init);
})();

(function() {
    var $popup,
        $content;

    var popup = APP.popup2 = new APP.Popup;

    popup.hide = function(callback) {
        return APP.Popup.prototype.hide.call(popup, callback);
    };

    popup._show = function(data, cssClass, onBeforeShow, callback) {
        $popup || init();

        var content,
            title;

        if($.isPlainObject(data)) {
            content = data.content || data.data;
            cssClass = data['class'] || data.cssClass || false;
            title = data.title;
        } else {
            content = data;
        }

        $content.empty();
        $popup.attr('class', 'petPopup2');
        $content.append(content);

        $('.popupClose', $popup).click(popup.hide);
        $('.ttip[title]', $content).tooltip();

        if(cssClass) {
            $popup.addClass(cssClass);
        }

        if($.isFunction(onBeforeShow)) {
            onBeforeShow();
        }

        if (title) {
            $('.popupTitle', $content).html(title);
        }

        $popup.fadeIn(100, callback);
    };

    popup._hide = function(callback) {
        $popup.fadeOut(100, callback);
    };

    function init() {
        $('#pagesWrap').append('<div id="popup2" style="display:none;"><div class="popupContent"></div></div>');
        $popup = $('#popup2');
        $content = $('.popupContent', $popup);
    }

    APP.ready(init);
})();

(function() {
    APP.scroll = function($e, params) {
        if(!$e[0]) {
            return false;
        }

        if (!params) params = {};

        var scroll = 0,
            scrollStep = 40,
            scrollHeight = 0,
            scrollMax,
            $wrap,
            $scrollBar,
            $top,
            $bottom,
            $bar,
            $pointer,
            timer,
            barHeight,
            pointerHeight,
            maxPointerTop,
            minPointerTop,
            barOffsetTop;

        /*
         $e.children().each(function() {
         scrollHeight += $(this).outerHeight(true);
         });
         */

        scrollHeight = $e.get(0).scrollHeight;
        scrollMax = Math.max(0, scrollHeight-$e.height());
        scrollMin = 0;

        $e.css({
            overflow: 'hidden'
        });

        if (!params.$wrap) {
            $wrap = $('<div>');
            $e.wrap($wrap);
            $wrap = $e.parent();
        }
        else {
            $wrap = params.$wrap;
        }
        $wrap.css({position: 'relative', paddingRight: params.padding ? params.padding + 'px' : '40px'});

        $scrollBar = $('<div>', {'class': 'petScrollbar'}).appendTo($wrap);
        $bar = $('<div>', {'class': 'petScrollbarLine'}).appendTo($scrollBar);
        barHeight = $bar.height();
        $pointer = $('<div>', {'class': 'petScrollPointer'}).appendTo($bar);
        pointerHeight = $pointer.height();
        maxPointerTop = barHeight - pointerHeight - (params.pointerMargin ? params.pointerMargin : 0);
        minPointerTop = params.pointerMargin ? params.pointerMargin : 0;
        barOffsetTop = $bar.offset().top;

        if(!scrollMax) {
            $scrollBar.hide();
        }

        if (!params.omitArrows) {
            $top = $('<div>', {'class': 'petScrollTop'}).appendTo($scrollBar);
            $bottom = $('<div>', {'class': 'petScrollBottom'}).appendTo($scrollBar);
            $top.mousedown(function() {
                scrollStart(-1);
            }).mouseup(scrollStop);

            $bottom.mousedown(function() {
                scrollStart(1);
            }).mouseup(scrollStop);
        }

        $wrap.bind('mousewheel', function(e, delta, deltaX, deltaY) {
            var dir = -1 * deltaY,
                pos = Math.max(scrollMin, Math.min(scrollMax, scroll+scrollStep*dir));

            scrollTop(pos);
            return false;
        });

        $pointer.mousedown(function() {
            APP.dom.body
                .bind('mousemove', move)
                .mouseup(function() {
                    APP.dom.body.unbind('mousemove', move);
                    document.onselectstart = function() {
                        return true;
                    };
                });

            document.onselectstart = function() {
                return false;
            };
        });

        function scrollStart(dir) {
            function s() {
                var pos = Math.max(scrollMin, Math.min(scrollMax, scroll+5*dir));
                scrollTop(pos);
            }
            timer = setInterval(s, 10);
            s();
        }
        function scrollStop() {
            clearInterval(timer);
        }

        function move(e) {
            var barY = Math.max(minPointerTop, Math.min(maxPointerTop, e.pageY-barOffsetTop-pointerHeight/2));
            $pointer.css('top', barY);
            setScrollByPointerY(barY);
        }

        function scrollTop(value) {
            if (value > scrollMax) value = scrollMax;
            scroll = value;
            $e.scrollTop(value);
            setPointerByScrollY(value);
            if (value !=0 && value == scrollMax) {
                $e.trigger('appscroll.end');
            }
        }

        function setScrollByPointerY(pointerY) {
            var percent = (pointerY - minPointerTop) / (maxPointerTop - minPointerTop),
                value = percent * (scrollMax - scrollMin) + scrollMin;

            scroll = value;
            $e.scrollTop(value);
            if (value !=0 && value == scrollMax) {
                $e.trigger('appscroll.end');
            }
        }

        function setPointerByScrollY(scrollY) {
            var percent = (scrollY - scrollMin) / (scrollMax - scrollMin);
            $pointer.css('top', percent * (maxPointerTop - minPointerTop) + minPointerTop);
        }

        function update() {
            scrollHeight = 0;
            /*            $e.children().each(function() {
             scrollHeight += $(this).outerHeight(true);
             });*/
            scrollHeight = $e.get(0).scrollHeight;
            scrollMax = Math.max(0, scrollHeight-$e.height());
            setPointerByScrollY($e.scrollTop());
            if (!scrollMax) { $scrollBar.hide(); }
            else { $scrollBar.show();}
        }

        return {
            update: function() {
                update();
            },
            scrollTo: function(y) {
                scrollTop(y);
            }
        }
    };
})();

(function($) {

    var types = ['DOMMouseScroll', 'mousewheel'];

    if ($.event.fixHooks) {
        for ( var i=types.length; i; ) {
            $.event.fixHooks[ types[--i] ] = $.event.mouseHooks;
        }
    }

    $.event.special.mousewheel = {
        setup: function() {
            if ( this.addEventListener ) {
                for ( var i=types.length; i; ) {
                    this.addEventListener( types[--i], handler, false );
                }
            } else {
                this.onmousewheel = handler;
            }
        },

        teardown: function() {
            if ( this.removeEventListener ) {
                for ( var i=types.length; i; ) {
                    this.removeEventListener( types[--i], handler, false );
                }
            } else {
                this.onmousewheel = null;
            }
        }
    };

    $.fn.extend({
        mousewheel: function(fn) {
            return fn ? this.bind("mousewheel", fn) : this.trigger("mousewheel");
        },

        unmousewheel: function(fn) {
            return this.unbind("mousewheel", fn);
        }
    });


    function handler(event) {
        var orgEvent = event || window.event, args = [].slice.call( arguments, 1 ), delta = 0, returnValue = true, deltaX = 0, deltaY = 0;
        event = $.event.fix(orgEvent);
        event.type = "mousewheel";

        // Old school scrollwheel delta
        if ( orgEvent.wheelDelta ) { delta = orgEvent.wheelDelta/120; }
        if ( orgEvent.detail     ) { delta = -orgEvent.detail/3; }

        // New school multidimensional scroll (touchpads) deltas
        deltaY = delta;

        // Gecko
        if ( orgEvent.axis !== undefined && orgEvent.axis === orgEvent.HORIZONTAL_AXIS ) {
            deltaY = 0;
            deltaX = -1*delta;
        }

        // Webkit
        if ( orgEvent.wheelDeltaY !== undefined ) { deltaY = orgEvent.wheelDeltaY/120; }
        if ( orgEvent.wheelDeltaX !== undefined ) { deltaX = -1*orgEvent.wheelDeltaX/120; }

        // Add event and delta to the front of the arguments
        args.unshift(event, delta, deltaX, deltaY);

        return ($.event.dispatch || $.event.handle).apply(this, args);
    }

})(jQuery);

(function() {
    window.openSaluteWindow = function(petId) {
        $.post('/pet/salute/?ajax=true', {'petId' : petId}, function(data) {
            popup.simple(data, {title:fsLang.get('pet_skills_salute_title'), width:600});
        });
    };

    window.openSkillGuestWindow = function(petId) {
        $.post('/pet/guestnew/options/?ajax=true', {'petId': petId}, function(data) {
            popup.simple(data, {title:fsLang.get('pet_skills_guest_title'), width:600});
        });
    };

    window.openQuestionWindow = function(tab, petId) {
        $.post('/pet/quiz/question/?ajax=true', {'tabName': tab, 'petId': petId}, function(data) {
            popup.simple(data, {title:fsLang.get('pet_skills_quiz_title'), width:600, tabs:true});
            if (tab != ''){
                tabsAction(tab);
            }
        });
    };

    window.trackPopupNews = function(el, id, blank){
        $.get('/pet/display/popupLink', {ajax:true, id:id}, function(data){
            if (!blank) {
                document.location.href = $(el).attr('href');
            }
        });
        return blank;
    }
})();

(function() {
    window.getFreePetMoney = function() {
        _ajax.get('/pet/ajaxwide/freemoney', {}, function(html) {
            pet.popup.data.push([html, 'wide freePetMoney']);
            pet.popup.show();
        });
    };
})();

(function() {
    window.roomPreview = function(roomId) {

        $('.roomPreview').remove();
        $('#petAreaWrap').width(830);

        var $room = $('<div>', {'class': 'roomPreview'})
            .css('background', 'url('+staticDomain+'/app/pet/img/furniture/'+roomId+'_closed_new.jpg)')
            .html((APP.currentPet.level >= 5 && (APP.myPet.id == APP.currentPet.id)) ? '<div class="button type3 showUpgradePopupBtn" style="position:absolute;top:50%;left:50%;margin:-18px 0 0 -110px">Расширить дом питомца</div>' : '')
            .appendTo($('#petHome'))
            .click(function() {
                $(this).remove();
                $('#petAreaWrap').width('');
            });

        if((APP.myPet.id == APP.currentPet.id) && APP.currentPet.level >= 5){
            $('.showUpgradePopupBtn',$room).click(function(){
                street.houseInfo();
            });
        }

        if(!$.cookie('petHouseUpgradeButton')){
            $.cookie('petHouseUpgradeButton',1,{expires:1});
            APP.arrow.show($('.showUpgradePopupBtn',$room),1500,function(){APP.arrow.hide();});
        }

        $room.tooltip({content: '<span class="homeUpdateIco"></span> ' + (roomId == 2 ? fsLang.get('pet_street_newroom') : fsLang.get('pet_street_newroom2'))});
    };
})();

(function() {
    APP.inviteFriends = function(source) {
        if(!$.cookie('show_invite_friends') || window.isOurIp) {
            $.get('/profile/invite/getEmailContacts/', {viewSource:source, ajax:true}, function(response) {
                if(response.ret) {
                    APP.popup.show(response.html, 'inviteFriends');
                    $.cookie('show_invite_friends', 1, 1, '/pet/');
                }
            });
        }
    };
})();

(function() {
    var timer,
        waitOperations = [];

    var operations = APP.operations = {
        tooltip: function(op, $element, fromSocialPopup) {
            var tooltipContent = '<div class="wrap"><h4>'+op.title,
                priceObj = APP.Price(op.cost);
            if(op.cost > 0) {
                var costText = op.cost;
                tooltipContent += '<small>Стоимость: <strong>' + costText + '</strong> <span class="'+(op.currency == 0 ? "fant" : "fm")+'Ico"></span></small>';
            }
            tooltipContent += '</h4>';

            if(op.limit_day > 0 && op.active) {
                op.day_count_left = Math.max(0, parseInt(op.day_count_left));
                tooltipContent += '<p class="small">Сегодня можно выполнить ещё '+op.day_count_left+' '+fsLang.plural(op.day_count_left, ['','раз','раза','раз'])+'</p>';
            }
            if(!op.active) {
                if(op.update_time) {
                    tooltipContent += '<p>Станет доступно через '+timeSmall(op.update_time)+'</p>';
                } else if(op.day_count_left < 1) {
                    tooltipContent += '<p>Это действие станет доступно только завтра</p>';
                } else {
                    tooltipContent += '<p>Действие не доступно</p>';
                }
            } else {
                var opHtml = "",
                    opHtml2 = "",
                    needSkills = ['opt_health','opt_hunger','opt_joy','opt_clear','opt_house_rating','opt_karma','opt_general'],
                    css,
                    viewVal;
                for(var property in op) {
                    if($.inArray(property, needSkills) == -1 || op[property] == 0) {
                        continue;
                    }
                    css = property;
                    if(property == 'opt_karma') {
                        css = op[property] > 0 ? ' karma_good' : 'karma_bad';
                        viewVal = '+'+Math.abs(op[property]);
                    } else if(property == 'opt_general') {
                        viewVal = (op[property] > 0 ? '+' : '')+op[property];
                    } else {
                        viewVal = (op[property] > 0 ? '+' : '')+op[property]+'%';
                    }
                    opHtml += '<li class="'+css+'"><em></em>'+viewVal+'</li>';
                }
                if(op.performer_operation) {
                    var perOp = op.performer_operation;
                    for(var property in perOp) {
                        if($.inArray(property, needSkills) == -1 || perOp[property] == 0 || perOp[property] == null) {
                            continue;
                        }
                        css = property;
                        if(property == 'opt_karma') {
                            css = perOp[property] > 0 ? ' karma_good' : 'karma_bad';
                            viewVal = '+'+Math.abs(perOp[property]);
                        } else if(property == 'opt_general') {
                            viewVal = (op[property] > 0 ? '+' : '')+perOp[property];
                        } else {
                            viewVal = (op[property] > 0 ? '+' : '')+perOp[property]+'%';
                        }
                        opHtml2 += '<li class="'+css+'"><em></em>'+viewVal+'</li>';
                    }
                }
                if(opHtml) {
                    if(APP.currentPet.ownerId != currentUser.userId || fromSocialPopup) {
                        tooltipContent += '<h5>Чужой питомец</h5>';
                    }
                    tooltipContent += '<ul>'+opHtml+'</ul><em class="clearing"></em>'
                }
                if(opHtml2) {
                    tooltipContent += '<h5>Твой питомец</h5><ul>'+opHtml2+'</ul><em class="clearing"></em>'
                }
            }
            tooltipContent += '<em class="clearing"></em></div>';

            if($element) {
                $element.tooltip({tooltipExt: true, extraClass: 'petTooltip', content: tooltipContent});
            } else {
                return tooltipContent;
            }
        },
        addProgress: function(operation, $operation, $timer) {
            $operation.addClass('unavailable');
            waitOperations.push({
                operation: operation,
                $operation: $operation,
                $timer: $timer
            });
        },
        startTick: function() {
            timer = setInterval(tick, 1000);
        },
        stopTick: function() {
            clearInterval(timer);
        }
    };

    function tick() {
        $.each(waitOperations, function(i) {
            if(this.operation.update_time <= 0) {
                this.operation.active = true;
                this.$operation.removeClass('unavailable');
                this.$timer.text('');
                waitOperations.splice(i, 1);
                operations.tooltip(this.operation, this.$operation);
                return false;
            } else {
                var date = new Date((--this.operation.update_time)*1000),
                    min = date.getMinutes(),
                    sec = date.getSeconds();

                if(min < 10) min = '0'+min;
                if(sec < 10) sec = '0'+sec;

                this.$timer.html(min+':'+sec);
            }
            operations.tooltip(this.operation, this.$operation);
        });
    }

    APP.OperationList = function(data) {
        this.data = data;
    };

    APP.OperationList.prototype = {
        init: function() {
            var T = this, i = 0;

            $.each(this.data, function() {
                T.renderOperation(this, ++i);
            });
        },
        renderOperation: function(op, i) {
            var T = this;

            if(!op.active && !op.update_time) return;
            var $operation = $('<li>', {'class': 'i'+i,onclick:'_gaq.push([\'_trackEvent\', \'Pet Navigation '+APP.stata.petHome+'\', \'middle '+ op.name+'\', \'\']);'}).appendTo(this.$list),
                $ico = $('<em>', {'class': 'ico icoSize40 '+op.css_class}).appendTo($operation),
                $timer = $('<em>', {'class': 'timer'}).appendTo($operation);

            if(op.cost > 0) {
                $('<em>', {'class': 'price'+(op.currency > 0 ? ' coins': '')}).appendTo($operation);
            }

            if(op.update_time > 0) operations.addProgress(op, $operation, $timer);

            operations.tooltip(op, $operation);

            var movePetToCenter = false,
                jumpStop = false,
                jump,
                val;
            if(APP.data.isOurIp){
                jump = function() { if(!jumpStop) $operation.find('.ico').animate({top: '-4px'}, 200).animate({top: 0}, 200, jump) };
            }else{
                jump = function() { if(!jumpStop) $operation.animate({top: '-7px'}, 200).animate({top: 0}, 200, jump) };
            }

            if (APP.animation.config[op.name] && APP.animation.config[op.name].items) {
                for (var key in APP.animation.config[op.name].items) { // check if current background will be used in operation
                    val = APP.animation.config[op.name].items[key];
                    if (val.pos && val.pos == 'rel') {
                        movePetToCenter = true;
                        break;
                    }
                }
            }

            $operation
                .bind('mouseenter', function() {
                    if($operation.hasClass('unavailable')) return;
                    $operation.stop(); jumpStop = false; jump();
                })
                .bind('mouseleave', function() { jumpStop = true })
                .bind('click', function() {
                    if($operation.hasClass('unavailable')) return;
                    if($.isFunction(op.event_click)) {
                        op.event_click(op.id, op.cost, op.currency > 0);
                    } else {
                        if(movePetToCenter && (T.pet.x < 100 || T.pet.x > T.pet.wrapperWidth - 100 )) {
                            T.pet.jumpTo(450, T.pet.y, function() {T.pet.action(op)}); // move pet to center before action
                        }
                        else {
                            T.pet.action(op);
                        }
                    }
                    if(op.time > 0) {
                        op.update_time = op.time;
                        operations.addProgress(op, $operation, $timer);
                    }
                    return false;
                });
        }
    };
})();


function randVal(min,max) { return rand(min,max) };
function rand(min,max) { return Math.floor(Math.random()*(max-min+1))+min }
function clog() { try { if(window.console && console.log) console.log.apply(console, Array.prototype.slice.call(arguments)) } catch(e) {} }
function query2obj (queryStr) {
    var obj = {};
    if(!queryStr || !queryStr.length) return obj;
    var params = queryStr.split('&'), param;
    for(var i = 0; i < params.length; ++i) {
        if(!params[i].length) continue;
        param = params[i].split('=');
        if(param[0].length) obj[param[0]] = param[1];
    }
    return obj;
}
function paramsUp(objA) {
    var n = 0;
    for(var i=0; i < objA.length; i++) {
        if(objA[i][0] && objA[i][1] && objA[i][1] != 0) {
            if(objA[i][0].is(':visible')) {
                var objO = objA[i][0].offset();
                if(objO) {
                    var left = objO.left + objA[i][0].width()/2;
                    var top = objO.top;
                    setTimeout((function(l, t, v) { return function() {
                        paramUp(l, t, v);
                    }})(left, top, objA[i][1]), n*700);
                    n++;
                }
            }
        }
    }
}
function paramUp(left, top, val) {
    if(APP.animation.currentName) return true;

    $('<em class="paramsUp" style="top:'+ (top + 20)  +'px; left:'+left+'px">'+val+'</em>').delay(200).appendTo(APP.dom.body).queue(function () {
        APP.sounds.playSound('interface','param_add');
        $(this).dequeue();
    }).fadeIn(250, function() {
        $(this).animate({top: '-=50px'}, {queue: false, duration: 1000}).delay(500).fadeOut(500);
        var T = $(this);
        T.timeOut = setTimeout(function() {
            T.remove();
            T = null;
        }, 1100);
    });
}
function clone(o) {
    if(!o || 'object' !== typeof o) return o;
    var c = 'function' === typeof o.pop ? [] : {}, p, v;
    for(p in o) {
        if(o.hasOwnProperty(p)) {
            v = o[p];
            if(v && 'object' === typeof v) c[p] = clone(v);
            else c[p] = v;
        }
    }
    return c;
}
function formatDate(timestamp) {
    var date = new Date(timestamp * 1000);
    return date.getDate() + ' ' + ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][date.getMonth()] + ' ' + date.getFullYear();
};
function object2array(object) {
    var arr = [];
    for(var i in object) arr.push(object[i]);
    return arr;
}

(function($) {
    $.fn.timer = function(seconds, options) {
        var settings = $.extend({
                callback: ""
                //format:
            }, options),
            style = ['visible','hidden']; // костыль для хрома
        /* ToDo: сделать нормальный таймер!!
         1. клерить $.fn.timer.interval если $.fn.timer.objs пустой
         3. добавить проверки на андефайнеты и прочие возможные ошибки
         5. Разобраться с костылем для хрома
         */
        if(!$.fn.timer.interval) {
            $.fn.timer.objs = [];
            var handler = function() {
                for(var i = 0; i < $.fn.timer.objs.length; i++) {
                    if($.fn.timer.objs[i] && $.fn.timer.objs[i][1] >= 0) {
                        if($.isFunction($.fn.timer.objs[i][2].format)) {
                            $($.fn.timer.objs[i][0]).html($.fn.timer.objs[i][2].format($.fn.timer.objs[i][1]));
                        } else {
                            $($.fn.timer.objs[i][0]).html(timeSmall($.fn.timer.objs[i][1], true));
                        }
                        if($.isFunction($.fn.timer.objs[i][2].step)) {
                            $.fn.timer.objs[i][2].step($($.fn.timer.objs[i][0]));
                        }
                        if ($.browser.webkit) { // тоже костыль для хрома
                            $($.fn.timer.objs[i][0]).css('overflow',style[$.fn.timer.objs[i][1] % 2]);
                        }
                        $.fn.timer.objs[i][1]--;
                    } else {
                        if($.isFunction($.fn.timer.objs[i][2].callback)) {
                            $.fn.timer.objs[i][2].callback($($.fn.timer.objs[i][0]));
                        }
                        $.fn.timer.objs.splice(i, 1);
                        i--;
                    }
                }
            };
            $.fn.timer.interval = setInterval(handler, 1000);
        }
        return this.each(function() {
            $.fn.timer.objs.push([this, seconds-1, settings]);
            if($.isFunction(settings.format)) {
                $(this).html(settings.format(seconds));
            } else {
                $(this).html(timeSmall(seconds, true));
            }
        });
    };
})(jQuery);

/**
 * создает массив из чисел от 1 до n и позволяет выбирать случайные числа из него, при этом удаляя их из массива
 */
(function() {
    APP.RandSet = function(n) {
        this.set = [];
        for(var i = 1; i <= n; ++i) this.set.push(i);
    };

    APP.RandSet.prototype = {
        get: function() {
            return this.set.splice(rand(0, this.set.length-1), 1)[0];
        }
    };
})();

(function() {
    APP.bonusFriend = function(friend) {
        if(typeof(friend) != 'object'){
            // resolve error
            fs.notify('Что-то не так, попробуй перезагрузить страницу');
            return;
        }
        var g = friend.gender == 'w' ? 'её' : 'его';

        _ajax.post('/pet/display/doYouKnow/', {friend: friend}, function(html){
            APP.popup.show({ // сразуже закроет предыдущий попап и покажет этот
                data: html,
                cssClass: 'freindsInvitePopup',
                beforeShow: function() {
                    APP.popup.title('Ты ' + g + ' знаешь?');
                }
            });
        });
    };
})();

(function() {
    APP.getFriends = function(callback, customOptions, getFriends, getALLFriends) {
        var options = {
            title: 'Выбери друга',
            minCount: 0,
            maxCount: 1,
            enableSearch:true,
            'class': null,
            contentBefore: null,
            contentAfter: null,
            buttonText: 'Выбрать',
            btnChooseAll: false,
            emptyFriends: '<div style="text-align: center">К сожалению, у тебя нет друзей.</div>'
        };

        getFriends = getFriends || ($.proxy(APP.friends.get, APP.friends));
        getALLFriends = getALLFriends || ($.proxy(APP.friends.getAll, APP.friends));

        $.extend(options, customOptions);

        var currentOffset = 0,
            itemsPerPage = 10,
            scrollPetStepCols = 3,
            scrollPerStepItems = scrollPetStepCols*2,
            loadItemsPetStep = 12,
            loadedItems = 0,
            currentScroll = 0,
            selectedFriends = [],
            selectedFriendItems = {},
            allFriendsList =[],
            searchFriendsList =[],
            isLongList = false,
            isLoadCompleted = false,
            $content = $('<div>'),
            $list = $('<div>', {'class': 'friendsList'}).appendTo($content),
            $scroll,
            $buttons = $('<div>', {'class': 'buttons'}).appendTo($content),
            $buttonOk = $('<div>', {'class': 'button'}).append(options.buttonText).appendTo($buttons),
            $allFriends = $(),
            $scrollButtons = $('<div>', {'class': 'scrollButtons'}).appendTo($content),
            $btnPrev = $('<div>', {'class': 'scrollArrow left bgBlue h'}).html('<em></em>').appendTo($scrollButtons),
            $btnNext = $('<div>', {'class': 'scrollArrow right bgBlue h'}).html('<em></em>').appendTo($scrollButtons),
            searchTimeInterval = 50,searchTimeout;
        if(options.btnChooseAll) {
            var $btnChooseAll = $('<div>',{'class':'button impButton'}).text('Выбрать всех').appendTo($buttons);
            $btnChooseAll.click(function(){
                loadAll(selectAllFriends);
            });
        }

        getFriends(0, 14, function(friends) {
            if(!friends.length) {
                APP.popup.show({
                    data: options.emptyFriends
                });
                return;
            }
            if(friends.length > 10) {
                isLongList = true;
                $scroll =  $('<div>', {'class': 'friendsListScroll'}).appendTo($list);
            } else {
                $list.addClass('inlineList');
            }

            if(friends.length > itemsPerPage && options.enableSearch){
                var $searchWrap = $('<div>',{'class':'searchWrap'}).prependTo($content),
                    $input = $('<input>',{'type':'text','class':'searchFriends',width:270}).appendTo($searchWrap);
                $('<span>'+fsLang.get('pet_app_search')+': </span>',{'class':'searchText'}).prependTo($searchWrap);
                $input.one('focus',function(){
                    loadAll();
                });
                $input.bind('keyup',function(){
                    searchFriends(event,$(this));
                });
            }

            if(options.contentBefore) $content.prepend(options.contentBefore);
            if(options.contentAfter) $content.append(options.contentAfter);

            renderFriends(friends);

            $buttonOk.click(function() {
                if(selectedFriends.length < options.minCount) {
                    return fs.notify('Выберите '+fsLang.plural(options.minCount, ['','одного друга','%d-х друзей','%d-х друзей'])+'!'),false;
                }
                APP.popup.hide();
                callback(selectedFriends);
            });

            $btnPrev.click(function() { move(-1) });
            $btnNext.click(function() { move(1) });

            APP.popup.show({
                data: $content,
                'class': 'getFriends' + (options['class'] ? ' '+options['class'] : ''),
                title: options.title,
                onShow: function() {
                    if(isLongList) updatePages();
                },
                onHide: options.onPpopupHide
            });
        });

        function move(dir) {
            if(dir > 0 && !isLoadCompleted && currentOffset+itemsPerPage+scrollPerStepItems > loadedItems-1) {
                getFriends(loadedItems, loadItemsPetStep, function(friends) {
                    if(!friends.length) {
                        isLoadCompleted = true;
                        return;
                    }
                    renderFriends(friends);
                    scrollAnimate(dir);
                });
            } else {
                scrollAnimate(dir);
            }
        }

        function loadAll(callback) {
            getALLFriends(function(friends) {
                allFriendsList = friends;
                if(isLongList) $scroll.empty();
                else $list.empty();
                //selectedFriends = [];
                //selectedFriendItems = {};
                isLoadCompleted = true;
                renderFriends(friends);
                if(isLongList) updatePages();
                if($.isFunction(callback)) callback();
            });
        }

        function scrollAnimate(dir) {
            var maxScroll = Math.max(0, Math.abs($scroll.width()-$list.width())),
                scrollStep = scrollPetStepCols * $list.find('.col').width();
            currentScroll = Math.max(0, Math.min(maxScroll, currentScroll+(dir > 0 ? scrollStep : -scrollStep)));
            $scroll.animate({left: -currentScroll+'px'});
            currentOffset += dir > 0 ? scrollPerStepItems : -scrollPerStepItems;
            currentOffset = Math.max(0, currentOffset);
            updatePages();
        }

        function updatePages() {
            var maxScroll = Math.max(0, $scroll.width()-$list.width());
            if(currentOffset == 0) {
                $btnPrev.hide();
            } else {
                $btnPrev.show();
            }
            if(currentScroll >= maxScroll && isLoadCompleted) {
                $btnNext.hide();
            } else {
                $btnNext.show();
            }
        }

        function renderFriends(friends) {
            loadedItems += (typeof(friends) != 'undefined' && friends) ? friends.length : 0;

            var i = -1;

            if(isLongList) {
                var $col = $('<div>', {'class': 'col'}).appendTo($scroll);
            }

            friends.sort(function(a, b) {
                if(a.vip_status == 0 && b.vip_status == 1) {
                    return 1;
                } else if(a.vip_status == 1 && b.vip_status == 0) {
                    return -1;
                } else {
                    return 0;
                }
            });

            $.each(friends, function() {
                var friend = this;

                if(isLongList && ++i > 1 && i % 2 == 0) {
                    $col = $('<div>', {'class': 'col'}).appendTo($scroll);
                }

                var $friend = $('<div data-user_id="'+friend.id+'" class="friend'+(friend.user_pet_id == APP.myPet.id ? ' isMe':'')+(this.vip_status == 1 ? ' vipUser ttip' : '')+(selectedFriendItems[friend.id] ? ' selected' : '')+'"></div>').appendTo(isLongList ? $col : $list);

                $allFriends = $allFriends.add($friend);

                if(selectedFriendItems[friend.id]) selectedFriendItems[friend.id] = $friend;
                $friend.html('<div class="ava">'+(this.vip_status == 1 ? '<em class="vipIco ttip" title="Участник Клуба Звёзд"></em>' : '')+'<img src="'+this.smallImage+'" /></div><div class="name">'+this.name+'</div>');

                $friend.data('friend', friend);
                $friend.unbind('click').click(selectFriend);
            });
        }

        function searchFriends(e,$input){
            var searchVal = $input.val(),kc= e.keyCode;
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(function(){
                if(allFriendsList || ((kc >= 48 && kc <= 90) || kc == 8)) {
                    var searchResult = [];
                    for(var i = 0; i < allFriendsList.length; i++) {
                        if((allFriendsList[i]['name']).toLowerCase().indexOf(searchVal.toLocaleLowerCase()) > -1) {
                            searchResult.push(allFriendsList[i]);
                        }
                    }
                    if(searchResult.length > 0) {
                        searchFriendsList = searchResult;
                        if(isLongList){
                            $scroll.empty();
                            $scroll.css({left: '0px'});
                            currentOffset = 0;
                            currentScroll = 0;
                        }else $list.empty();
                        renderFriends(searchResult);
                    } else {
                        $scroll.html('<p class="large">' + fsLang.get('friends_search_none_found', '{value}', $('.searchFriends').val()) + '</p>');
                    }
                    updatePages();
                }
            },searchTimeInterval);
        }

        function selectFriend(e,obj) {
            var $this = obj ? obj : $(this),
                friend = $this.data('friend'),
                petId = friend.user_pet_id;

            if(petId == APP.myPet.id) return fs.notify('Нельзя выбирать самого себя'),false;
            if(selectedFriendItems[friend.id]) {
                selectedFriendItems[friend.id].removeClass('selected');
                delete selectedFriendItems[friend.id];
                selectedFriends.splice($.inArray(friend.id, selectedFriends),1);
            } else {
                if(options.maxCount > 1 && selectedFriends.length >= options.maxCount) return fs.notify('Нельзя выбрать больше '+options.maxCount+'-х друзей!'),false;

                selectedFriends.push(friend);
                selectedFriendItems[friend.id] = $this;
                $this.addClass('selected');

                if(selectedFriends.length > options.maxCount) {
                    var prevId = selectedFriends.shift().id;
                    selectedFriendItems[prevId].removeClass('selected');
                    delete selectedFriendItems[prevId];
                }
            }
        }
        function selectAllFriends() {
            var count = 1;
            $('.friendsList .friend').not('.isMe').each(function(){
                selectFriend(false,$(this));
                if(count == options.maxCount) return false;
                count++;
            });
        }
    };
})();

(function() {
    APP.doOperation = function(operation, customParams, customUrl, dfdFinish) {
        if(!$.isPlainObject(operation)) {
            operation = {id: operation};
        }

        var dfd = new $.Deferred();
        dfdFinish = dfdFinish || new $.Deferred();

        if(operation.vip == 1 && !APP.myPet.vip) {
            errorNoVip(operation, dfd);
            return dfd;
        }
        if(operation.cost) {
            if(operation.currency == APP.CURRENCY_MONEY && currentUser.userCash < operation.cost) {
                errorNoMoney(operation, dfd, fn);
                return dfd;
            } else if(currentPetMoney < operation.cost) {
                errorNoPetMoney(operation, dfd);
                return dfd;
            }
        }
        fn();

        function fn() {

            (function() {
                var args = {operation: operation};
                dfd.resolve(args);
                APP.trigger('operation_start', args);
            })();

            var params = {
                pet: APP.currentPet.id,
                operationId: operation.id,
                petinfo: true,
                json: true,
                ajax: true
            };

            if(typeof streamer != 'undefined' && streamer.supported) {
                params.streamerSupport = 1;
            }

            if(customParams) {
                $.extend(params, customParams);
            }

            if (APP.data.petIncidents && APP.data.petIncidents) {
                params.incidents = APP.data.petIncidents;
            }

            _ajax.post(customUrl || APP.data.doOperationUrl, params, function(html, status, response) {
                if (response.redirect) {
                    window.location.href = location.protocol+'//'+projectDomain+$.trim(response.redirect);
                    return;
                }
                if(response.petmoney) {
                    setPetMoney(response.petmoney);
                }
                if(response.money) {
                    setTopCash(response.money);
                }
                if (response.questHtml){
                    var $questHtml = $('#questHtml'+response.questHtml.questId);
                    if($questHtml[0]){
                        $questHtml.html(response.questHtml.html);
                    } else {
                        $('<div id="questHtml'+response.questHtml.questId+'">'+response.questHtml.html+'</div>').appendTo('#questsHtmlData');
                    }
                }

                var args = {operation: operation, response: response};
                APP.doOperation.response = response;
                APP.trigger('operation_finish', args);

                if(response.status == 'ok') {
                    //APP.trigger('operation_finish', args);
                    dfdFinish.resolve(args);
                    return;
                } else {
                    APP.trigger('operation_fail', args);
                    dfdFinish.reject({ response: response });
                }

                switch(response.error_desc) {
                    case 'no_money':
                        errorNoMoney(operation, dfd, fn);
                        break;
                    case 'no_petmoney':
                        errorNoPetMoney(operation, dfd);
                        break;
                    case 'no_event_money':
                        errorNoEventMoney(operation, dfd);
                        break;
                    case 'no_vip':
                        errorNoVip(operation, dfd);
                        break;
                    case 'bodyguard_defended':
                        fs.notify('Действие не удалось, питомца защитил телохранитель.');
                        APP.module('home').ready(function() {
                            if (this.home.flash.all.servantId1) {
                                this.home.flash.all.servantId1.callMethod('securityProtection');
                            }
                        });
                        break;
                    case 'invalid_hash':
                        document.location.href = '/pet/?invalidHash=1';
                        break;
                    default:
                        //fs.notify('Ошибка!');
                        break;
                }
            }, 'json').fail(function(){
                dfdFinish.reject(false);
            });
        };

        return dfd;
    };

    function errorNoMoney(operation, dfd, successCallback) {

        var isOwner = true;
        if (APP.data.myPetId != APP.currentPet.id){
            isOwner = false;
        }
        var oldBalance = currentUser.userCash;
        fs.buy({
            serviceId: 122,
            params: {pet_id: APP.currentPet.id, operation_id: operation.id, user_is_owner: isOwner},
            callback: function(isBuy, isNotMoney, newBalance, additionalInfo){
                if (isBuy == 0 && isNotMoney == 1 && newBalance > oldBalance){
                    successCallback();
                } else {
                    fs.notify('Недостаточно ФМ!');
                }
            }
        });
    }

    function errorNoPetMoney(operation, dfd) {
        notMoney(operation.id);
    }

    function errorNoEventMoney(operation, dfd) {
        $('#eventMoney').trigger('click');
    }

    function errorNoVip(operation, dfd) {
        showVipBuyingPopup(false, 'action');
    }
})();

(function() {
    var Quests = APP.Quests = function(selector) {
        var T = this;

        APP.Base.call(this);

        this.selector = selector;

        this.init();
    };

    $.extend(Quests.prototype, APP.Base.prototype);

    Quests.prototype.init = function () {
        var T = this;

        APP.refresh.handler(function (response) {
            if (typeof (response.currentQuests) != 'undefined') {
                T.updateData(response.currentQuests);
                T.draw();
            }
        });

        APP.module('home').ready(function() {
            this.home.pet.ready(function () {
                this.bind('action_finish.quests',function (e,p) {
                    if (typeof(T.ops[p.id])=='undefined' || typeof(T.ops[p.id])=='undefined') return;
                    for (var i in T.ops[p.id]) {
                        (function (quest) {
                            APP.animation.one('finish',function () {
                                quest.progress(p.id);
                            });
                        })(T.ops[p.id][i]);
                    }
                });
            });
        });

        if (typeof streamer != 'undefined' && streamer.supported) {
            if (APP.debug) console.log('APP.Quests socket: subscribing');
            streamer.subscribe('pet', function (type, data) {
                if(type == 'pet' || type == 'pet_quest'){
                    if (APP.debug) console.log('APP.Quests socket: data received');
                    var quest = T.getQuest(data.id);
                    if (quest) {
                        if (APP.debug) console.log('APP.Quests socket: quest found');
                        setTimeout(function () {
                            if (APP.debug) console.log('APP.Quests socket: checking for animation', APP.animation.currentName);
                            if (APP.animation.currentName) {
                                if (APP.debug) console.log('APP.Quests socket: waiting for animation');
                                APP.animation.one('finish', function () {
                                    if (APP.debug) console.log('APP.Quests socket: animation finished');
                                    quest.completedInfo(data.id);
                                });
                            } else {
                                if (APP.debug) console.log('APP.Quests socket: no animation');
                                quest.completedInfo(data.id);
                            }
                        }, 1000);
                    }
                }
            });
        }

        this._init();
    };

    Quests.prototype.append = function() {
        var $wrapper = this.$wrapper = $(this.selector),
            T = this;

        $wrapper.empty();

        var $iconsListWrap = this.$iconsListWrap = $('<div>', {'class': 'iconsListWrap'}).appendTo($wrapper);
        this.$iconsList = $('<div>', {'class': 'iconsList'}).appendTo($iconsListWrap);

        this.$btnUp = $('<div>', {'class': 'scrollBtn up h'}).appendTo($wrapper);
        this.$btnDown = $('<div>', {'class': 'scrollBtn down h'}).appendTo($wrapper);

        if(this.data) {
            this.draw();
        }
    };

    Quests.prototype.draw = function() {
        if(!this.data) return;

        var T = this;

        this.$iconsList.empty();

        this.trigger('redraw');

        var questsWithTimers = []
        for(var i = 0, l = this.data.length; i < l; ++i) {
            this.$iconsList.append(this.data[i].render(this));
            if (this.data[i].life_time > 0) {
                questsWithTimers.push(this.data[i]);
            }
        }

        if (questsWithTimers.length > 2) {
            questsWithTimers.sort(function (a, b) {
                return a.life_time - b.life_time;
            });
        }
        for (var i = 0, l = questsWithTimers.length; i < l; i++) {
            if (i < 2) {
                /*if (!questsWithTimers[i].start_shown) {
                 questsWithTimers[i].open();
                 }*/
            } else {
                questsWithTimers[i].stopTimer();
            }
        }

        this.initScroll();
        this.initHelp();
    };

    Quests.prototype.updateData = function(data) {
        var oldData = this.data || [],
            oldIds = this.ids || {};
        this.data = [];
        this.ids = {};
        this.ops = {};
        var q,i,quest;
        for(var i in data) {
            q = data[i];
            if (typeof oldIds[q.id] == 'undefined') {
                i = this.data.push(quest = new Quest(q))-1;
            } else {
                i = this.data.push(quest = oldData[oldIds[q.id]])-1;
                delete oldIds[q.id];
                quest.updateData(q);
            }
            this.ids[q.id] = i;
            for (var op_i = 0; op_i < quest.actions.length; op_i++) {
                if (!this.ops[quest.actions[op_i].operation_id]) {
                    this.ops[quest.actions[op_i].operation_id] = [];
                }
                this.ops[quest.actions[op_i].operation_id].push(quest);
            }
        }

        for (var oldId in oldIds) {
            oldData[oldIds[oldId]].destroy();
        }

        this.trigger('updateData');
    };

    Quests.prototype.getQuest = function(id) {
        var i = this.ids[id];
        if(typeof i === 'undefined') return false;
        return this.data[i];
    };

    Quests.prototype.initScroll = function() {
        var T = this,
            wrapHeight = this.$iconsListWrap.height(),
            containerHeight = this.$iconsList.outerHeight(),
            scrollMax = this.scrollMax = Math.max(0, containerHeight - wrapHeight),
            scrollSpeed = 300/1000;

        this.$btnUp
            .unbind('mouseenter.scroll').bind('mouseenter.scroll', function() { scrollStart(-1) })
            .unbind('mouseleave.scroll').bind('mouseleave.scroll', function() { scrollStop() });

        this.$btnDown
            .unbind('mouseenter.scroll').bind('mouseenter.scroll', function() { scrollStart(1) })
            .unbind('mouseleave.scroll').bind('mouseleave.scroll', function() { scrollStop() });

        updatePagination(this);

        function scrollStart(dir) {
            var currTop = T.$iconsList.position().top,
                targetTop = dir > 0 ? -scrollMax : 0;
            T.$iconsList.animate({top: targetTop}, {easing: 'linear', duration: Math.round(Math.abs(currTop - targetTop)/scrollSpeed), complete: function() { updatePagination(T) }});
        }

        function scrollStop() {
            T.$iconsList.stop();
            updatePagination(T);
        }
    };

    Quests.prototype.initHelp = function() {};

    Quests.prototype.scrollTo = function (id, callback) {
        var T = this,
            quest = this.getQuest(id);

        if(!quest || !quest.$quest) return;

        var questTop = quest.$quest.position().top,
            scroll = -this.$iconsList.position().top,
            wrapperHeight = this.$iconsListWrap.height();

        // top
        if(questTop - scroll < 0) { // scroll up
            this.$iconsList.animate({top: -questTop+'px'}, {easing: 'linear', duration: 250, complete: function() { updatePagination(T); if (callback) callback(); }});
        } else if(questTop > scroll + wrapperHeight) {
            this.$iconsList.animate({top: -questTop+wrapperHeight-80+'px'}, {easing: 'linear', duration: 250, complete: function() { updatePagination(T); if (callback) callback(); }});
        } else if (callback) {
            callback();
        }
    };
    Quests.prototype.hide = function(noAnimate) {
        if(noAnimate) {
            this.$wrapper.hide();
        } else {
            this.$wrapper.animate({left: -100}, 500);
        }
    };
    Quests.prototype.show = function(noAnimate) {
        if(noAnimate) {
            this.$wrapper.css('left', 0).show();
        } else {
            this.$wrapper.show().css('left', -100).animate({left: 0}, 500);
        }
    };

    /*
     * Добавление хинта к квесту. Метод сам бдит обновление списка квестов и навешивает имеющиеся хинты на вновь появившиеся квесты.
     * @questId int Идентификатор квеста
     * @hint mixed  Собственно сам хинт. Можно передать экземпляр APP.QuestHint, APP.QuestHintSimple или любой другой объект, имеющий метод .attach(quest),
     *              либо же функцию (на самом деле будет создан экземпляр APP.QuestHint на ее основе)
     */
    Quests.prototype.addHint = function (questId, hint) {
        if ($.isFunction(hint)) {
            hint = new APP.QuestHint(hint);
        }
        var T = this,
            quest,
            eventName = 'updateData.questHint'+questId,
            fn = function (quest, hint) {
                hint.attach(quest);
                quest.one('destroy', function () {
                    hint.stopAllHints();
                });
            };
        if (quest = this.getQuest(questId)) {
            fn(quest, hint);
        } else {
            this.bind(eventName, function () {
                var quest;
                if (quest = T.getQuest(questId)) {
                    fn(quest, hint);
                    T.unbind(eventName);
                }
            });
        }
    };


    function updatePagination(quests) {
        var scrolled = Math.abs(quests.$iconsList.position().top);
        if(scrolled < quests.scrollMax) {
            quests.$btnDown.removeClass('h');
        } else {
            quests.$btnDown.addClass('h');
        }
        if(scrolled > 0) {
            quests.$btnUp.removeClass('h');
        } else {
            quests.$btnUp.addClass('h');
        }
    }

    var Quest = APP.Quest = function(data) {
        $.extend(this, data);

        var $trigger = $('<div>');
        this.one = $.proxy($trigger.one, $trigger);
        this.bind = $.proxy($trigger.bind, $trigger);
        this.unbind = $.proxy($trigger.unbind, $trigger);
        this.trigger = $.proxy($trigger.trigger, $trigger);
    };

    Quest.prototype = {
        render: function(quests) {
            var T = this,
                $quest = this.$quest = $('<div>', {'id': 'quest'+this.id, 'class': 'quest '+this.css_class}),
                $ico = this.$ico = $('<div>', {'class': 'icoQuest icoSize80 '+this.css_class}).appendTo($quest);

            this.quests = quests;

            $('<div>', {'class': 'arrow'}).text('Задание').appendTo($quest);

            $quest.click(function() {
                T.open();
            });

            if(this.start_shown == 1) {
                $quest.tooltip({content: this.title});
            } else {
                $quest.addClass('new');
                $quest.tooltip({content: 'Новое задание'});
            }

            this.startTimer();

            return $quest;
        },
        startTimer: function () {
            this.stopTimer();
            if(this.life_time && this.life_time > 0) {
                var T = this;

                function fn() {
                    if(T.life_time <= 0) {
                        T.stopTimer();
                        T.$quest.remove();
                        return;
                    }
                    T.$timer.text(timeSmall(--T.life_time,true));
                }

                this.$timer = $('<div>', {'class': 'timer'}).text('00:00:00').appendTo(this.$quest),
                    this.timer = setInterval(fn, 1000);

                fn();

                this.quests.unready(function() {
                    T.stopTimer();
                });
                this.quests.one('redraw', function() {
                    T.stopTimer();
                });
            }
        },
        stopTimer: function () {
            if (this.timer) {
                clearInterval(this.timer);
                this.timer = null;
                this.$timer.remove();
            }
        },
        open: function() {
            var T = this;

            this.isOpen = true;

            this.isNew(false);

            $.getJSON('/pet/quest/info/', {id: this.id, json: 1}, function (response) {
                if (response.status=='redirect') {
                    document.location.href = resp['data'];
                    return;
                } else if (response.status != 'ok') {
                    return fs.notify('Ошибка!'),false;
                }

                var data = response.data;

                if (data.html.story) {
                    var timer;
                    APP.popup.show({
                        content:data.html.story,
                        cssClass:'quest ' + data.cssClass.story,
                        title:data.quest.title,
                        onShow:function () {
                            T.trigger('showStory');

                            var $okButton = $('#popup .questButtonOk').click(function () {
                                APP.popup.hide();
                            });
                        },
                        onHide:function () {
                            if(timer)clearInterval(timer);
                            T.trigger('hideStory');
                        }
                    });
                }

                if (data.html.progress) {
                    APP.popup.show({
                        content:data.html.progress,
                        cssClass:'quest ' + data.cssClass.progress,
                        title:data.quest.title,
                        onShow:function () {
                            T.trigger('showProgress');
                            $('#popup .questButtonOk').click(function () {
                                if (data.redirect) {
                                    document.location.href = data.redirect;
                                } else {
                                    APP.popup.hide();
                                }
                            });
                        },
                        onHide:function () {
                            T.trigger('hideProgress');
                        }
                    });
                }

            });
        },
        close: function () {
            if (this.isOpen) {
                APP.popup.hide();
            }
        },
        showProgress: function() {
            if (!this.start_shown) return false;
            var T = this;
            T.quests.scrollTo(this.id,function () {
                T.$quest.append(
                    $('<div>', {
                        'class': 'progress',
                        'text': fsLang.get('pet_quest_progress')
                    }).animate({'margin-left':'20px'},400).animate({'margin-left':'0px'},200)
                        .delay(100).animate({'margin-left':'10px'},400).animate({'margin-left':'0'},200)
                        .delay(1000).fadeOut(200, function () { $(this).remove() })
                );
            });
        },
        progress: function (opId) {
            this.progress_info.actions[opId][0]++;
            this.trigger('progress', opId);
            this.showProgress();
        },
        getAwards: function(choose) {
            var T = this;
            _ajax.post('/pet/quest/getAward/',{ajax:1,quest:this.id,choose:choose},function (html, status, data) {
                T.close();
                if (status==1) {
                    APP.pages.current.refresh();
                } else {
                    document.location.reload();
                }
            });
        },
        completedInfo: function(){
            this.isOpen = true;

            var T = this;
            $.post('/pet/quest/completedInfo/', {id: this.id, json: 1}, function (resp) {
                if (resp['status']=='ok') {
                    var data = resp['data'];

                    APP.popup.show({
                        content: data.html,
                        cssClass: data.cssClass,
                        title: data.quest.title,
                        onShow:function () {
                            T.trigger('showCompleted');
                        },
                        onHide: function () {
                            T.trigger('hideCompleted');
                        }
                    });

                    pageScrollAnimate(0);
                } else {
                    popup.alert(fsLang.get('error_try'));
                }
            }, 'json');
        },
        isNew: function (newVal) {
            if (typeof newVal != 'undefined') {
                this.start_shown = !newVal;
                if (this.start_shown) {
                    this.$quest.removeClass('new');
                    this.$quest.tooltip({content: this.title});
                } else {
                    this.$quest.addClass('new');
                    this.$quest.tooltip({content: 'Новое задание'});
                }
            }
            return this.start_shown;
        },
        updateData: function (data) {
            $.extend(this.progress_info, data.progress_info);
            this.trigger('updateData');
        },
        destroy: function () {
            //TODO make some uninitialization

            this.trigger('destroy');
        }
    };
})();

(function (APP) {
    if (typeof pet == 'undefined') {
        pet = {quest: {}};
    }
    if (!pet.quest) {
        pet.quest = {};
    }
    APP.arrow = pet.quest.arrow = {
        obj:null,
        hide:function () {
            if(this.obj) {
                if(!fs.ie) {
                    this.obj.fadeOut(100);
                } else {
                    this.obj.hide();
                }
            }
        },
        showMultiple:function(objects, sleep, callback) {
            if (!objects || !objects[0]) {
                if (callback) {
                    callback();
                }
                return;
            }
            var obj = objects.shift(),
                T = this;
            this.show(obj, sleep, function () {
                T.showMultiple(objects,sleep,callback);
            });
        },
        arrowId:0,
        show:function(obj, sleep, callback, up, zIndex) {
            if (!obj || !$(obj)[0] || !$(obj).is(':visible')) {
                if (callback) {
                    callback();
                }
                return;
            }
            this.arrowId++;
            if (!this.obj) {
                this.obj = $('<div id="helpArrow"></div>');
                $("body").append(this.obj);
            }
            if (zIndex) {
                this.obj.css("z-index", zIndex);
            }
            APP.sounds.playSound('interface', 'arrow');
            var objO = obj.offset();
            var objW = obj.width() / 2 - 20;
            var speedTime = 350;
            var topA = objO.top - this.obj.height();
            var d = 30;
            this.obj.removeClass("up");
            if ((topA - 30) < 0 || up) {
                this.obj.addClass("up");
                topA = topA + obj.height() + 40;
                d = -30;
            }
            this.obj.stop(true, true);
            if (!fs.ie) {
                this.obj.fadeIn(300);
            } else {
                this.obj.show();
            }
            this.obj
                .animate({top: topA + "px", left: objO.left + objW}, speedTime)
                .animate({top: topA - d + "px"}, 250)
                .animate({top: topA + "px"}, 250)
                .animate({top: topA - d + "px"}, 250)
                .animate({top: topA + "px"}, 250, function () {
                    if (typeof (callback) != "undefined") {
                        var curArrow = pet.quest.arrow.arrowId;
                        setTimeout(function () {
                            if (curArrow == pet.quest.arrow.arrowId) {
                                callback();
                            }
                        }, sleep);
                    }
                });
            if ((topA + 178) > fs.windowH) {
                pageScrollAnimate(topA - fs.windowH + 250);
            }
        }
    }
})(window.APP);

(function (APP) {
    APP.QuestHintFunc = function (fn) {
        this.fn = fn;
        this.dfd = null;
    };
    APP.QuestHintFunc.prototype = {
        exec: function () {
            this.reject();
            var dfd = this.dfd = $.Deferred();

            $.when(this.fn.apply(window, arguments)).then(function () {
                dfd.resolve();
            }, function () {
                dfd.reject();
            });

            return this.dfd;
        },
        resolve: function () {
            if (this.dfd) {
                this.dfd.resolve(arguments);
            }
        },
        reject: function () {
            if (this.dfd) {
                this.dfd.reject(arguments);
            }
        },
        isResolved: function () {
            if (this.dfd) {
                return this.dfd.isResolved();
            }

            return false;
        },
        isRejected: function () {
            if (this.dfd) {
                return this.dfd.isRejected();
            }

            return false;
        }
    };
    /*
     * Квестовый хинт. Берет на себя прослушивание обновления списка квестов, разруливание очередности хинтов.
     * В конфиг можно подставлять либо объект со списком страниц и массивом коллбеков для них. Каждый коллбек должен возвращать Deferred-объект,
     * и ресолвить его тогда, когда можно перейти к следующему шагу хинта.
     *
     * config:
     * {pagename: [function(quest){...}, function(quest){...}, ...], pagename: ...}
     * либо
     * function (quest) {...}
     */
    APP.QuestHint = function (config) {
        this.config = config;
        this.init();
    };
    APP.QuestHint.prototype = {
        init: function () {
            if ($.isPlainObject(this.config)) {
                var pageConfig;
                for (var pagename in this.config) {
                    pageConfig = this.config[pagename];
                    for (var stepIdx = 0, l = pageConfig.length; stepIdx < l; stepIdx++) {
                        pageConfig[stepIdx] = new APP.QuestHintFunc(pageConfig[stepIdx]);
                    }
                }
            } else if ($.isFunction(this.config)) {
                this.config = new APP.QuestHintFunc(this.config);
            }
        },
        attach: function (quest) {
            var T = this;
            this.quest = quest;
            this.eventNamespace = 'quest'+this.quest.id;
            quest.bind('hideProgress', function () {
                T.startHint();
            });
        },
        startHint: function () {
            if ($.isPlainObject(this.config)) {
                var T = this,
                    page;
                this.currSteps = {};
                for (var pagename in this.config) {
                    this.currSteps[pagename] = 0;
                    page = APP.pages.get(pagename);
                    if (page) {
                        page.unbind('open.'+this.eventNamespace)
                            .bind('open.'+this.eventNamespace, function (e, data) {
                                T.stopHint();
                                T.showHint();
                            });
                    }
                }
            }

            this.stopHint();
            this.showHint();
        },
        showHint: function () {
            if ($.isPlainObject(this.config)) {
                var pagename = APP.pages.current.name,
                    pageConfig = this.config[pagename],
                    currStep = this.currSteps[pagename],
                    T = this;
                if (!pageConfig) return;
                if (pageConfig && currStep < pageConfig.length) {
                    $.when(pageConfig[currStep].exec(this.quest)).done(function () {
                        T.currSteps[pagename]++;
                        T.showHint();
                    });
                } else {
                    APP.pages.current.unbind('open.'+this.eventNamespace);
                    this.currSteps[pagename] = 0;
                }
            } else {
                this.config.exec(this.quest);
            }
        },
        stopHint: function (pagename) {
            if ($.isPlainObject(this.config)) {
                pagename = pagename || APP.pages.current.name;
                var pageConfig = this.config[pagename];
                if (!pageConfig) return;
                this.currSteps[pagename] = 0;
                for (var stepIdx = 0, l = pageConfig.length; stepIdx < l; stepIdx++) {
                    pageConfig[stepIdx].reject();
                }
                var page = APP.pages.get(pagename);
                if (page) {
                    page.unbind('open.'+this.eventNamespace)
                }
            } else {
                this.config.reject();
            }
        },
        stopAllHints: function () {
            if ($.isPlainObject(this.config)) {
                for (var pagename in this.config) {
                    this.stopHint(this.config[pagename]);
                }
            } else {
                this.config.reject();
            }
        }
    };

    /*
     * Эту штуку можно использовать для создания стандартных хинтов со стрелочками. Такие хинты использовались в старых квестах.
     *
     * config:
     * {
     *     pagename: {
     *         op_id: [{
     *             elem: $('#elem'), // конкретный элемент для тыка в него стрелкой
     *             selector: '#elem', // либо селектор элемента для того, чтобы выбрать элемент уже непосредственно в момент срабатывания хинта
     *             duration: 2000, // задержка для стрелки (через какое время она исчезнет) в мс
     *             delay: 0, // задержка перед выполнением хинта
     *             wait: 0, // задержка после выполнения хинта
     *             resolve: string || function || object
     *         }, function (quest) {return $.Deferred}, ... ]
     *     }
     * }
     * resolve:
     *     string: 'mouseenter', 'click' // можно указать строку - название события, на которое надо подписаться
     *     function: function (event) { return $.Deferred }
     *     object: {
     *         event: string, // название события
     *         obj: ..., // объект, на который вешается обработчик события
     *         condition: function (event, ...) {return true || false}, // условие, сообщающее о том, является ли обрабатываемое событие искомым.
     *                                                                  // Если является, произойдет переход на следующий шаг хинта и отписывание от события
     *         waitAnimation: true || false // Ждать ли завершения проигрываемой анимации перед переходом на следующий шаг хинта
     *     }
     */
    APP.QuestHintSimple = function (config) {
        this.config = {};
        var pageConfig, opConfig, callback,
            T = this;
        for (var pagename in config) {
            pageConfig = config[pagename];
            this.config[pagename] = [];
            for (var op_id in pageConfig) {
                opConfig = pageConfig[op_id];
                for (var stepIdx = 0; stepIdx < opConfig.length; stepIdx++) {
                    callback = (function (step, op_id) {
                        var fn = function () {
                            var dfd = $.Deferred();

                            if (T.quest.progress_info.actions[op_id][0] >= T.quest.progress_info.actions[op_id][1]) {
                                dfd.resolve();
                            } else if ($.isFunction(step)) {
                                $.when(step(T.quest)).done(function () {
                                    dfd.resolve();
                                });
                            } else {
                                var elem = step.elem || $(step.selector);
                                APP.arrow.show(elem, step.duration || 2000, function () {
                                    APP.arrow.hide();
                                });

                                //сделаем ресолв по умолчанию на клик
                                step.resolve = step.resolve || 'click';
                                if (typeof step.resolve == 'string') {
                                    elem.one(step.resolve, function () {
                                        dfd.resolve();
                                    });
                                } else if ($.isFunction(step.resolve)) {
                                    $.when(step.resolve(T.quest)).done(function () {
                                        dfd.resolve();
                                    });
                                } else if ($.isPlainObject(step.resolve)) {
                                    var resolve = $.extend({
                                            event: 'action_finish',
                                            condition: function (e, op) {
                                                return op.id == op_id;
                                            },
                                            waitAnimation: true
                                        }, step.resolve),
                                        eventName = resolve.event+'.questHint'+T.quest.id;
                                    resolve.obj
                                        .unbind(eventName)
                                        .bind(eventName, function () {
                                            if (!resolve.condition || resolve.condition.apply(T.quest, arguments)) {
                                                setTimeout(function () {
                                                    if (APP.animation.currentName && resolve.waitAnimation) {
                                                        APP.arrow.hide();
                                                        APP.animation.one('finish',function () {
                                                            dfd.resolve();
                                                        });
                                                    } else {
                                                        dfd.resolve();
                                                    }
                                                }, 100);
                                                resolve.obj.unbind(eventName)
                                            }
                                        });
                                }
                            }

                            return dfd;
                        };

                        if (step.delay) {
                            fn = (function (fn) {
                                return function () {
                                    var dfd = $.Deferred();

                                    setTimeout(function () {
                                        $.when(fn()).done(function () {
                                            dfd.resolve();
                                        });
                                    }, step.delay);

                                    return dfd;
                                };
                            })(fn);
                        }
                        if (step.wait) {
                            fn = (function (fn) {
                                return function () {
                                    var dfd = $.Deferred();

                                    $.when(fn()).done(function () {
                                        setTimeout(function () {
                                            dfd.resolve();
                                        }, step.delay);
                                    });

                                    return dfd;
                                };
                            })(fn);
                        }

                        return fn;
                    })(opConfig[stepIdx], op_id);
                    this.config[pagename].push(callback);
                }
            }
        }
        this.init();
    };
    APP.personalitySupplyDrop = function(count, cssClass, $target) {
        if (count <= 0 || !cssClass) return;
        var $wrapper = $('#petHome'),
            i;
        if (APP.pages.current.name == 'alley') {
            $wrapper = $('#tab-content');
        }
        for (i=0; i<count; i++) {
            this.dropParam({
                'class': cssClass + ' icoSize40',
                $wrapper: $wrapper,
                $target: $target,
                value: 1
            }, 1);
        }
    };

    APP.personalityShowFirstPopup = function(supplyClass) {
        var content = '<div class="image ' + supplyClass + ' icoSize55"></div>' +
            '<div class="message">А вот и твоё первое пирожное! Собирая их, ты сможешь развивать личность своего питомца и открывать новые действия. Продолжай выполнять различные действия, чтобы получить больше пирожных.</div>' +
            '<div class="button">Узнать больше</div>';
        APP.popup.show({
            content: content,
            title: 'Твоё первое пирожное',
            'class': 'personalityFirstSupply',
            onShow: function() {
                $('#popup .button').click(function() {
                    APP.popup.hide();
                    if (APP.pages.current.name == 'home') {
                        APP.m.home.home.showPersonalityPopup();
                    }
                    else {
                        APP.pages.get('home').open(null,{openPersonality: 1, blockPopup: 1});
                    }
                });
            }
        });
    };

    APP.ticker = {
        timeDelay: function(callback,delay){
            var tickerTimeout,startTime,remainTime = delay,t=this;
            t.pause = function(){
                clearTimeout(tickerTimeout);
                remainTime -= new Date() - startTime;
            };
            t.resume = function(){
                startTime = new Date();
                tickerTimeout = setTimeout(callback,remainTime);
            };
            t.resume();
        },
        checkShow: function(data){
            if(data.immediate) return true;
            if(data.type != APP.data.currServiceId) return true;
            if((data.type == APP.data.currServiceId) && typeof(data.subtype) != 'undefined' && data.subtype != APP.data.currPageId){
                return true;
            }
            return false;

        },
        showPetHome: function(type,data){  //тикер для всех локаций, где есть рамка дома пета, в .т.ч карматоп
            if(APP.ticker.checkShow(data)) {
                var $tickersWrap = $('#tickersHomeWrap'),
                    $tickerBlock = $('<div>',{'class':'tickerBlock'}).appendTo($tickersWrap),
                    $tickerClose = $('<em>',{'class':'icoSm icoSmCross fl-r'}).appendTo($tickerBlock),
                    $tickerIco = $('<em>',{'class':'serviceIco '+data.icoСlass}).appendTo($tickerBlock),
                    $tickerText = $('<div>',{'class':'tickerText'}).html(data.text + '<br />').appendTo($tickerBlock),
                    $tickerBtn = $('<span>',{'class':'button small tickerBtn nclear'}).text('Перейти').appendTo($tickerText),
                    timeoutDelay;

                $tickerBlock.click(function(){
                    $.post('/pet/notification/tickerStats'+data.tickerUrlParams,{ajax:1,clicked:1},function(){     //stata
                        window.location = data.url + data.urlParams ;
                    });
                });

                $tickerClose.click(function(){
                    $tickerBlock.animate({'margin-left':210},200,'swing',function(){
                        $tickerBlock.remove();
                        /*stata*/
                        $.post('/pet/notification/tickerStats'+data.tickerUrlParams,{ajax:1,closed:1},function(){
                            return;
                        });
                    });
                    return false;
                });


                $tickerBlock.animate({'margin-left':0},200,'swing',function(){
                    timeoutDelay = new APP.ticker.timeDelay(function(){
                        $tickerBlock.animate({'margin-left':210},200,'swing',function(){
                            $tickerBlock.remove();
                        });
                    },10000);
                    $tickerBlock.hover(
                        function(){
                            timeoutDelay.pause();
                        },
                        function(){
                            timeoutDelay.resume();
                        }
                    );
                });
            }
        },
        //этот тикер выпадает во всех петовских внешних приложениях + сноу и серф
        showOtherApps: function(type,data){
            if(APP.ticker.checkShow(data)) {
                var $tickersWrap = $('#tickerOthersWrap').css({display:'none'}),
                    $tickerBlock = $('<div>',{'class':'tickerBlock'}).appendTo($tickersWrap),
                    $tickerBtn = $('<div>',{'class':'tickerBtn'}).html('&raquo;').appendTo($tickerBlock),
                    $tickerIco = $('<em>',{'class':'serviceIco '+data.icoСlass}).appendTo($tickerBlock),
                    $tickerText = $('<div>',{'class':'tickerText'}).html(data.text).appendTo($tickerBlock),
                    timeoutDelay;

                $tickersWrap.fadeIn('fast');
                $tickerBlock.click(function(){
                    $.post('/pet/notification/tickerStats'+data.tickerUrlParams,{ajax:1,clicked:1},function(){     //stata
                        window.location = data.url + data.urlParams ;
                    });
                });
                timeoutDelay = new APP.ticker.timeDelay(function(){
                    $tickerBlock.fadeOut('fast',function(){
                        $tickerBlock.remove();
                    });
                },20000);
                $tickerBlock.hover(
                    function(){
                        timeoutDelay.pause();
                    },
                    function(){
                        timeoutDelay.resume();
                    }
                );
            }
        },
        showRequest: function (data) {
            if (data.abtest) return APP.ticker.showRequestV2(data);

            var $tickersWrap = $('#tickersHomeWrap');
            if (!$tickersWrap.length) {
                $tickersWrap = $('<div>', { 'id':'tickersHomeWrap' }).appendTo($('#petAreaWrap'));
            }

            var $tickerBlock = $('<div>', { 'class':'tickerRequestBlock' }).appendTo($tickersWrap).css({ left: '100%', opacity: 0 }),
                $tickerClose = $('<div>', { 'class':'tickerRequestClose tr-opacity-03' }).html('<i class="icn icn-white icn-cross"></i>').appendTo($tickerBlock),
                $tickerTitle = $('<div>', { 'class':'tickerRequestTitle' }).appendTo($tickerBlock),
                $tickerUsers = $('<div>', { 'class':'tickerRequestUsers' }).appendTo($tickerBlock),
                $tickerLink = $('<div>', { 'class':'tickerRequestLink' }).appendTo($tickerBlock);

            $('<div>', { 'class':'tickerRequestTitleIcon' }).prependTo($tickerTitle)
            $('<span>', { 'class': 'tickerRequestTitleText' }).text(data.title).appendTo($tickerTitle);
            $('<img>', { 'class':'tickerRequestServiceIcon', src: data.serviceIco }).appendTo($tickerLink);
            $('<a>').text(data.linkText).appendTo($tickerLink);

            if (data.users && data.users.length) {
                if (data.users.length > 1) {
                    for (var i = 0, l = data.users.length; i < l; ++i) {
                        $('<img>', { 'class':'tickerRequestUser', src: data.users[i].avatar }).appendTo($tickerUsers);
                    }
                } else {
                    $('<img>', { 'class':'tickerRequestUser', src: data.users[0].avatar }).appendTo($tickerUsers);
                    $('<span>', { 'class':'tickerRequestUsername' }).text(data.users[0].name).appendTo($tickerUsers);
                }
            }


            $tickersWrap.fadeIn('fast');
            $tickerBlock.animate({ left: 0, opacity: 1 }, 'fast');

            var closeBlock = function () {
                $tickerBlock.fadeOut('fast',function(){
                    $tickerBlock.remove();
                });
            };

            timeoutDelay = new APP.ticker.timeDelay(function(){
                closeBlock();
            }, 10000);

            $tickerBlock.hover(
                function(){
                    timeoutDelay.pause();
                },
                function(){
                    timeoutDelay.resume();
                }
            ).click(function(e) {
                    if (checkEvent(e)) return;

                    closeBlock();

                    window.location = data.serviceUrl;
                });

            $tickerClose.click(function (e) {
                sp(e);
                timeoutDelay.pause();

                closeBlock();
            });
        },
        // AB test
        showRequestV2: function (data) {
            var $tickersWrap = $('#tickersHomeWrap');
            if (!$tickersWrap.length) {
                $tickersWrap = $('<div>', { 'id':'tickersHomeWrap' }).appendTo($('#petAreaWrap'));
            }

            var $tickerBlock = $('<div>', { 'class':'tickerRequestV2Block' }).appendTo($tickersWrap).css({ left: '100%', opacity: 0 }),
                $tickerClose = $('<div>', { 'class':'tickerRequestV2Close tr-opacity-03' }).html('<i class="icn icn-gray icn-cross"></i>').appendTo($tickerBlock),
                $tickerTitle = $('<div>', { 'class':'tickerRequestV2Title arial' }).appendTo($tickerBlock),
                $tickerUsers = $('<div>', { 'class':'tickerRequestV2Users' }).appendTo($tickerBlock),
                $tickerButton = $('<div>', { 'class':'ibtn  ibtn-blue tickerRequestV2Button' }).text(data.linkText).appendTo($tickerBlock);

            $('<img>', { 'class':'tickerRequestV2TitleIcon', src: data.serviceIco }).prependTo($tickerTitle)
            $('<span>', { 'class': 'tickerRequestV2TitleText' }).html('<strong>'+data.serviceTitle+'</strong>'+data.title).appendTo($tickerTitle);

            if (data.users && data.users.length) {
                if (data.users.length > 1) {
                    for (var i = 0, l = data.users.length; i < l; ++i) {
                        $('<img>', { 'class':'tickerRequestV2User', src: data.users[i].avatar }).appendTo($tickerUsers);
                    }
                } else {
                    $('<img>', { 'class':'tickerRequestV2User', src: data.users[0].avatar }).appendTo($tickerUsers);
                    $('<span>', { 'class':'tickerRequestV2Username' }).text(data.users[0].name).appendTo($tickerUsers);
                }
            }


            $tickersWrap.fadeIn('fast');
            $tickerBlock.animate({ left: 0, opacity: 1 }, 'fast');

            var closeBlock = function () {
                $tickerBlock.fadeOut('fast',function(){
                    $tickerBlock.remove();
                });
            };

            timeoutDelay = new APP.ticker.timeDelay(function(){
                closeBlock();
            }, 10000);

            $tickerBlock.hover(
                function(){
                    timeoutDelay.pause();
                },
                function(){
                    timeoutDelay.resume();
                }
            ).click(function(e) {
                    if (checkEvent(e)) return;

                    closeBlock();

                    window.location = data.serviceUrl;
                });

            $tickerClose.click(function (e) {
                sp(e);
                timeoutDelay.pause();

                closeBlock();
            });
        }
    }

    APP.ready(function() {
        if (typeof streamer != 'undefined' && streamer.supported) {
            if (APP.debug) console.log('personality: subscribing');
            /*Socket subscribe*/
            if (APP.debug) console.log('pet_ticker: subscribing');
            streamer.subscribe('pet', function (type, data) {
                if(type == 'pet_ticker'){
                    if (!APP.data.isProduction) {
                        clog('pet_ticker: data recieved: ');
                        clog(data);
                    }
                    /*stata*/
                    $.post('/pet/notification/tickerStats'+data.tickerUrlParams,{ajax:1,received:1},function(){
                        return;
                    });
                    var tickerPetHome = $('#petAreaWrap').length;
                    if(tickerPetHome && $('#petAreaWrap').html().length){
                        if(!$('#tickersHomeWrap').length)$('<div>',{'id':'tickersHomeWrap'}).appendTo($('#petAreaWrap'));
                        APP.ticker.showPetHome(type,data);
                    }else{
                        if(!$('#tickerOthersWrap').length)$('<div>',{'id':'tickerOthersWrap'}).appendTo($('#petHeader .petInfo'));
                        APP.ticker.showOtherApps(type,data);
                    }
                }
                if(type == 'petpersonality') {
                    if (!APP.data.isProduction) {
                        clog('personality: data recieved: ');
                        clog(data);
                    }
                    APP.personalitySupplyDrop(data.count, data.supply_class, $('#petPersonality'));

                    if (data.first_time) {
                        setTimeout(function() {
                            APP.arrow.hide();
                            APP.personalityShowFirstPopup(data.supply_class);
                        }, 1500);
                    }
                }
            });
        }
    });

    $.extend(APP.QuestHintSimple.prototype, APP.QuestHint.prototype);
    APP.QuestHintSimple.prototype.stopHint = function () {
        APP.arrow.hide();
        APP.QuestHint.prototype.stopHint.call(this);
    };
    APP.QuestHintSimple.prototype.stopAllHints = function () {
        APP.arrow.hide();
        APP.QuestHint.prototype.stopAllHints.call(this);
    };
})(window.APP);

(function() {
    var df = APP.df = {},
        queue = APP.df.queue = new APP.EventQueue(true),
        lock = false;

    APP.pages.ready(function() {
        APP.pages.bind('close', function() { lock = true });
    });

    df.next = function() {
        if(lock) return false;
        _ajax.get('/pet/dataFlow/getnext/', {}, function(html, status, data) {
            if(data.status == 'no_data') return;
            df.exec(data);
        });
    };

    df.exec = function(data) {
        clog(data);
        lock = false;
        switch(data.data_id) {
            /*picture craft ny 2014*/
            case df.EVENT_POPUP_NY_PICTURE:
                APP.module('home').ready(function(){
                    this.home.ready(function(){
                        if(APP.myPet.id == APP.currentPet.id)
                            this.pictureCraft.showPopup();
                    });
                });
                break;
            /*candy christmas box ny 2014*/
            case df.EVENT_POPUP_CHRISTMAS_BOX:
                APP.module('home').ready(function(){
                    this.home.ready(function(){
                        var home = this;
                        home.candyBox.showPopup();
                    });
                });
                break;
            // эти события показываем обычными попапами
            case df.EVENT_POPUP_DAY_BONUS:
            case df.EVENT_POPUP_NEWS:
            case df.EVENT_POPUP_NEW_LEVEL:
            case df.EVENT_POPUP_NOTIFY:
                if(data.content || data.html) {
                    df.popup(data.content || data.html, data['class'] || data.cssClass, data.title);
                }
                break;

            // что-то есть в URL
            case df.EVENT_URL_PARAM:

                // ?inviteFriends=1 ?startPet=1 ?inviteNew=1
                if(data.renderData && data.renderData.inviteSource) {
                    df.inviteFriends(data.renderData.inviteSource);
                }

                // ?returnDays=3
                else if(data.data.paramName == 'returnDays' && data.data.paramValue == 3) {
                    df.returnDays3();

                    // other
                } else {
                    df.popup(data.content || data.html, data['class'] || data.cssClass, data.title);
                }
                break;

            // начало временного квеста
            case df.EVENT_POPUP_QUEST_START:
                df.questStart(data.data.questId);
                break;

            // заканчивается ВИП
            case df.EVENT_POPUP_VIP_ENDED:
                df.vipPopup();
                break;

            // новогодние подарки
            case df.EVENT_POPUP_GIFT:
                APP.module('home').ready(function() {
                    if(data.data.type == 'ny') {
                        this.home.giftNY(function() {
                            queue.release();
                            df.next();
                        });
                    } else {
                        this.home.giftChristmas(function() {
                            queue.release();
                            df.next();
                        });
                    }
                });
                break;

            case df.EVENT_ACTION_PHRASE:
                APP.module('home').ready(function() {
                    if(data.data.subtype == 'frozen_show') {
                        this.home.ready(function() {
                            this.screenFrost(function() {
                                queue.release();
                                df.next();
                            });
                        });
                    } else {
                        // TODO
                    }
                });
                break;

            case df.EVENT_POPUP_H_LOVE_IS:
                APP.module('home').ready(function() {
                    this.home.ready(function() {
                        this.showLoveIsPopup(function() {
                            queue.release();
                            df.next();
                        });
                    });
                });
                break;

            case df.EVENT_POPUP_8MARCH:
                APP.module('home').ready(function() {
                    this.home.ready(function() {
                        this.show8marchGift(function() {
                            queue.release();
                            df.next();
                        });
                    });
                });
                break;


            case df.EVENT_POPUP_H_MARCH_CATS:
                APP.module('home').ready(function() {
                    this.home.ready(function() {
                        this.showMarchCatsPopup(function() {
                            queue.release();
                            df.next();
                        });
                    });
                });
                break;

            case df.EVENT_POPUP_APP:
                queue.exec(function() {
                    if (data.data.abtest) {
                        iPopup.open(data.content, {
                            title: data.title,
                            noOverlayClose: true,
                            style: {
                                width: 630,
                                myclass: data['class'] + ' font-large'
                            },
                            onopen: function () {
                                APP.petAppRecommendPopup.init();
                            },
                            onclose: function () {
                                if (!APP.petAppRecommendPopup || !APP.petAppRecommendPopup.clicked) {
                                    $.get('/pet/ajaxwide/appRecommendPopupClosed/', {ajax: 1});
                                }

                                queue.release();
                                df.next();
                            }
                        });
                    } else {
                        APP.popup.show({
                            content: data.content,
                            'class': data['class'],
                            title: data.title,
                            onHide: function() {
                                if (!APP.petAppRecommendPopup || !APP.petAppRecommendPopup.clicked) {
                                    $.get('/pet/ajaxwide/appRecommendPopupClosed/', {ajax: 1});
                                }

                                queue.release();
                                df.next();
                            }
                        });
                    }
                });
                break;

            default: queue.release();
        }
    };

    df.popup = function(content, cssClass, title) {
        queue.exec(function() {
            APP.popup.show({
                content: content,
                'class': cssClass,
                title: title,
                onHide: function() {
                    queue.release();
                    df.next();
                }
            });
        });
    };

    df.inviteFriends = function(inviteSource) {
        queue.exec(function() {
            APP.inviteFriends(inviteSource);
            queue.release();
            df.next();
        });
    };

    df.returnDays3 = function() {
        queue.exec(function() {
            APP.module('home').ready(function() {
                var home = this.home;
                home.ready(function() {
                    APP.animation.start('pet_love', null, function () {
                        var $bar = $('#petHappy .scale .bar'),
                            cssRanges = [25,50,75],
                            i = 0,
                            cRange = 0;
                        $bar
                            .removeClass('less25 less50 less75')
                            .css('width', '20%')
                            .delay(1000)
                            .animate({
                                width: '60%'
                            }, {
                                duration: 2000,
                                step: function (now) {
                                    for (i = 0; i < cssRanges.length; i++) {
                                        cRange = cssRanges[i];
                                        if (now < cRange) {
                                            $bar.addClass('less'+cRange);
                                            if (i > 0) {
                                                $bar.removeClass('less'+cssRanges[i-1]);
                                            }
                                            break;
                                        }
                                    }
                                }
                            });
                        $('#petHappy .info').text('60%');
                        pet.quest.arrow.show($bar.parent(), 2000, function () { pet.quest.arrow.hide(); queue.release(); df.next(); });
                        home.quests.getQuest(50441).open();
                    }, APP.modules.home.home.flash);
                });
            });
        });
    };

    df.questStart = function(questId) {
        queue.exec(function() {
            APP.module('home').ready(function() {
                this.home.ready(function() {
                    if(APP.data.isOurIp) {
                        var q = this.quests.getQuest(questId);
                        q.open();
                        q.one('hideProgress', function() { queue.release(); df.next() });
                    } else {
                        $('#questIco'+questId).click();
                        queue.release();
                        df.next();
                    }
                });
            });
        });
    };

    df.vipPopup = function() {
        queue.exec(function() {
            APP.showVipPopup(null, null, function() {
                df.next();
                queue.release();
            });
        });
    };

    df.questComplete = function(questId) {
        queue.exec(function() {
            pet.quest.completedInfo(questId, function() {
                queue.release();
                df.next();
            });
        });
    };
})();

(function() {
    APP.showVipPopup = function(customText, fromService, onHide) {
        _ajax.get('/pet/vip/popupbuy/', {ajax: true, popupType: 1, fromService: fromService}, function(data) {
            APP.popup.show({
                content: data,
                'class': 'vipPopup',
                beforeShow: function() {
                    if(customText) {
                        $('#popup.vipPopup .desc').html(customText);
                    }
                },
                onHide: onHide
            });
        });
    };
})();

(function() {
    var Price = APP.Price = function(price, params) {
            var defaultParams = {
                currency: APP.CURRENCY_MONEY,
                discount: 0,
                count: 1
            }

/*            if (APP.data.isSale && (!params || params.currency != APP.CURRENCY_PETMONEY)) {
                defaultParams.discount = 50;
            }

*/

            if (params && params.currency == APP.CURRENCY_PETMONEY && !params.fantDiscount) {
                params.discount = 0;
            }

            params = $.extend({}, defaultParams, currentPageParams, params);

            return {
                getString: function(withoutIco) {
                    return getPriceString(price, params.discount, params.currency, withoutIco, params.count);
                },
                getPrice: function() {
                    return applyDiscount(price, params.discount, params.currency, params.count);
                },
                getFullPrice: function() {
                    return round(price * params.count, params.currency);
                },
                updateCount: function(newCount) {
                    if (typeof newCount == 'number') params.count = newCount;
                },
                isFm: function() {
                    return !(params.currency == APP.CURRENCY_PETMONEY);
                }
            }
        },
        fmIco = '<span class="fmIco"></span>',
        fantIco = '<span class="fantIco"></span>',
        currentPageParams = {};

    function getPriceString(price, discount, currency, withoutIco, count) {
        var string;
        if (discount && discount > 0 && discount < 100) {
            string = '<s>' + round(price * count, currency) + '</s> <b>' + applyDiscount(price, discount, currency, count) + '</b>';
        }
        else {
            string = round(price * count, currency);
        }

        if (!withoutIco) {
            string += ' ' + (currency == APP.CURRENCY_PETMONEY ? fantIco : fmIco);
        }
        return '<span class="price">' + string + '</span>';
    }

    function applyDiscount(price, discount, currency, count) {
        var priceFor1 = price*(1 - discount/100);
        return round(priceFor1 * count, currency);
    }

    function round(price, currency) {
        if (currency == APP.CURRENCY_PETMONEY) {
            return Math.round(price);
        }
        else {
            // округяем так, чтобы в конце всегда оставалось 2 знака (даже нули), toFixed(1) нужен для того, чтобы исправлять ошибки ЭВМ (например 0.28 * 100 = 28.000000000000004)
            var result = (Math.round((price*100).toFixed(1))/100);
            result = Math.max(0.01, result).toFixed(2);
            return result;
        }
    }

    Price.fmIco = function() { return fmIco; }
    Price.fantIco = function() { return fantIco; }
    Price.ico = function(currency) {return currency == APP.CURRENCY_PETMONEY ? fantIco : fmIco; }
})();

(function() {
    var selectedFriends = [],
        loadedFriends = {},
        cachedTabs = {},
        $wrapper,
        $selectedFriendsPanel,
        $friendList,
        $buttonSend,
        $buttonSendAll,
        defaultPopupParams = {
            title: 'Запрос помощи',
            'class':'requestPopup'
        },
        friendsScroll,
        selectedFriendsScroll,
        currOffset = 0,
        currMode,
        modeAll = 3,
        hasMoreFriends = false,
        requestLimit,
        requestLeft,
        selectLimit,
        friendsCount;

    APP.request = function(appId, params, popupParams, imgParams, notifParams) {
        if (!appId) return;
        if (!params) params = {};
        if (!imgParams) imgParams = {};
        if (!notifParams) notifParams = {};
        selectedFriends = [];
        hasMoreFriends = false;
        currOffset = 0;
        selectLimit = 0;
        friendsCount = 0;
        popupParams = preparePopupParams(popupParams);

        var ajaxParams = $.extend({_ajax: 1, app: appId, loadMore: true}, params);

        renderRequest(ajaxParams).done(function(response) {
            cacheFriends(response.data.friendsInfo);
            hasMoreFriends = response.data.friendsNext;
            requestLimit = response.data.fullLimit;
            requestLeft = response.data.restLimit;
            selectLimit = response.data.selectLimit;
            friendsCount = response.data.friendsCount;
            APP.popup.show($.extend({},
                    defaultPopupParams,
                    popupParams,
                    {
                        content: response.html,
                        beforeShow: function() {
                            $wrapper = $('#popup .popupContent');
                            $buttonSend = $('.requestsSendButton .send', $wrapper).hide();
                            $buttonSendAll = $('.requestsSendButton .sendAll', $wrapper);
                            initFriendList();
                            initRequestObj(imgParams, notifParams);
                            ajaxParams.loadMore = false;
                            initTabs(ajaxParams);
                            if ($.isFunction(popupParams.beforeShow)) {
                                popupParams.beforeShow();
                            }

                            if (!friendsCount) {
                                $buttonSendAll.disable('click');
                            }
                            else {
                                $buttonSendAll.enable('click');
                            }

                            if (selectLimit > 0){
                                $buttonSendAll.disable('click').hide();
                            }

                            //клик по кнопке Отправить
                            $buttonSend.click(function() {
                                if (!selectedFriends.length) {
                                    fs.notify('Вы не выбрали ни одного друга');
                                    return false;
                                }
                                if (selectLimit > 0 && selectedFriends.length > selectLimit) {
                                    fs.notify('Нельзя выбирать больше ' + fsLang.plural(selectLimit, fsLang.get('pet_request_select_limits')));
                                    return false;
                                }
                                sendRequest(appId, params, notifParams)
                                    .done(function(requestParams, response) {
                                        requestLeft -= selectedFriends.length;

                                        if ($.isFunction(popupParams.onSuccess)) {
                                            popupParams.onSuccess(requestParams, response);
                                        }

                                        animateAttemptsBar(requestLimit - requestLeft, function() {
                                            removeSelectedFriends();
                                            if (requestLeft > 0) {
                                                showRestFriends(ajaxParams);
                                            }
                                            fs.notify('Отправлено');
                                        });
                                    })
                                    .fail(function(error) {
                                        fs.notify('Ошибка');
                                    });
                            });

                            //клик по кнопке Выбрать всех и отправить
                            $buttonSendAll.click(function() {
                                sendAll(appId, $.extend({mode: currMode}, params), notifParams)
                                    .done(function(requestParams, response) {

                                        var availableFriendsCount = friendsCount,
                                            newAttemptsValue;

                                        if (availableFriendsCount >= requestLeft) {
                                            requestLeft -= requestLeft;
                                            newAttemptsValue = requestLimit;
                                        }
                                        else {
                                            requestLeft -= availableFriendsCount;
                                            newAttemptsValue = requestLimit - requestLeft;
                                        }

                                        if ($.isFunction(popupParams.onSuccess)) {
                                            popupParams.onSuccess(requestParams, response);
                                        }

                                        animateAttemptsBar(newAttemptsValue, function() {
                                            fs.notify('Отправлено');
                                            if (requestLeft == 0) {
                                                setTimeout(APP.popup.hide, 1000);
                                            }
                                            else {
                                                showRestFriends(ajaxParams);
                                            }
                                        });
                                    })
                                    .fail(function(error) {
                                        fs.notify('Ошибка');
                                    });
                            });
                        },
                        onShow: function() {
                            if ($.isFunction(popupParams.onShow)) {
                                popupParams.onShow();
                            }

                            friendsScroll = APP.scroll(
                                $friendList,
                                {
                                    $wrap: $('.avaliableFriends', $wrapper),
                                    pointerMargin: 2
                                }
                            );

                            currMode = $('.petTabItem.sel', $wrapper).data('mode');

                            var isLoading = false;
                            $friendList.bind('appscroll.end', function() {
                                if (hasMoreFriends && !isLoading) {
                                    isLoading = true;
                                    loadMoreFriends(ajaxParams).done(function(response) {
                                        var friendList = response.data.friendsInfo;
                                        cacheFriends(friendList);
                                        for (var i=0; i<friendList.length; i++) {
                                            addFriendToList(friendList[i]);
                                        }
                                        friendsScroll.update();
                                        hasMoreFriends = response.data.friendsNext;
                                        cacheTab(false, response.data.friendsInfo, hasMoreFriends);
                                        isLoading = false;
                                    });
                                }
                            });

                            selectedFriendsScroll = APP.scroll(
                                $('.selectedFriends .friendsItemsList', $wrapper),
                                {
                                    $wrap: $('.selectedFriends', $wrapper),
                                    pointerMargin: 2
                                }
                            );

                            cacheTab(false, response.data.friendsInfo, hasMoreFriends);
                        },
                        onHide: function() {
                            if ($.isFunction(popupParams.onHide)) {
                                popupParams.onHide();
                            }
                            cachedTabs = {};
                        }
                    })
            );
        });
    };

    function showRestFriends(ajaxParams) {
        var params = $.extend(ajaxParams, {loadMore:true, mode: 1});
        renderRequest(params).done(function(response) {
            $('.petTabItem.sel', $wrapper).removeClass('sel');
            $('.petTabItem:data(mode=' + response.data.requestMode + ')', $wrapper).addClass('sel');
            hasMoreFriends = response.data.friendsNext;
            friendsCount = response.data.friendsCount;
            loadTab(response.data.friendsInfo);
            currMode = params.mode;
            cacheTab(params.mode, response.data.friendsInfo, hasMoreFriends, friendsCount);
        });
    };

    //попап
    function preparePopupParams(params) {
        var newParams = $.extend({}, params);

        if (newParams.content) { delete newParams.content; }
        if (newParams['class']) { newParams['class'] += ' requestPopup';}

        return newParams;
    };

    function animateAttemptsBar(newValue, callback) {
        var newProgress = Math.round(newValue / requestLimit * 100),
            currValue = requestLimit - requestLeft;

        $('.petProgressCompleted', $wrapper)
            .animate({width: newProgress + '%'}, {
                duration: 1000,
                step: function(progress) {
                    currValue = Math.floor(progress / 100 * requestLimit);
                    $('.petProgressText .sent', $wrapper).text(currValue);
                },
                complete: function() {
                    $('.petProgressText .sent', $wrapper).text(newValue);
                    if ($.isFunction(callback)) {
                        callback();
                    };
                }
            });
    };

    // список друзей
    function initFriendList() {
        if (!$wrapper || !$wrapper.length) return;
        $friendList = $('.avaliableFriends .friendsItemsList', $wrapper);
        $selectedFriendsPanel = $('.selectedFriends .friendsItemsList', $wrapper);

        $('.avaliableFriendItem', $friendList).click(function() {
            var $this = $(this);
            toggleFriend($this.data('id'));
        });
    };

    function addFriendToList(friend) {
        var $block = $('<div>', {'class': 'avaliableFriendItem id' + friend.id});
        $block
            .data('id', friend.id)
            .html('<em class="check"></em><img class="userImage" src="' + friend.smallImage + '" width="24" height="24"/>' + friend.name)
            .appendTo($friendList)
            .toggleClass('selected', isFriendSelected(friend.id))
            .click(function() {
                toggleFriend(friend.id);
            });

        return true;
    };

    function isFriendSelected(id) {
        for (var i=0; i<selectedFriends.length; i++) {
            if (selectedFriends[i] == id) return true;
        }
        return false;
    };

    function toggleFriend(id) {
        if (isFriendSelected(id)) {
            unselectFriend(id);
        }
        else {
            selectFriend(id);
        }
    };

    function selectFriend(id) {
        if (isFriendSelected(id)) return false;

        if (selectLimit > 0 && selectedFriends.length >= selectLimit) {
            fs.notify('Нельзя выбирать больше ' + fsLang.plural(selectLimit, fsLang.get('pet_request_select_limits')));
            return false;
        };
        if (selectedFriends.length >= requestLeft) {
            fs.notify('У вас недостаточно запросов, чтобы выбрать еще одного друга');
            return false;
        };
        selectedFriends.push(id);
        $('.avaliableFriendItem:data(id=' + id + ')', $friendList).addClass('selected');

        var $block = $('<div>', {'class': 'selectedFriendItem', 'title': loadedFriends[id].name});
        $block
            .data('id', id)
            .html('<img class="userImage" src="' + loadedFriends[id].smallImage + '" width="24" height="24"/>' + getShortName(loadedFriends[id].name) + '<em class="cross"></em>')
            .appendTo($selectedFriendsPanel)
            .find('.cross')
            .click(function() {
                unselectFriend(id);
            });

        selectedFriendsScroll.update();
        $buttonSend.show();
        $buttonSendAll.hide();
        return true;
    };

    function unselectFriend(id) {
        for (var i=0; i<selectedFriends.length; i++) {
            if (selectedFriends[i] == id) {
                selectedFriends.splice(i,1);
                $('.selectedFriendItem:data(id=' + id + ')', $selectedFriendsPanel).remove();
                $('.avaliableFriendItem:data(id=' + id + ')', $friendList).removeClass('selected');
                selectedFriendsScroll.update();
                if (!selectedFriends.length) {
                    $buttonSend.hide();
                    if (selectLimit == 0){
                        $buttonSendAll.show();
                    }
                }
                return true;
            }
        }
        return false;
    };

    function loadMoreFriends(params) {
        currOffset++;
        return renderRequest($.extend({offset: currOffset}, params));
    };

    function cacheFriends(friends) {
        for (var id in friends) {
            loadedFriends[friends[id].id] = friends[id];
        }
    };

    function removeSelectedFriends() {
        $selectedFriendsPanel.empty();
        for (var i=0; i<selectedFriends.length; i++) {
            $('.avaliableFriendItem:data(id=' + selectedFriends[i] + ')', $friendList).remove();
        }
        selectedFriends = [];
        selectedFriendsScroll.update();
        friendsScroll.update();
        $buttonSend.hide();
        if (selectLimit == 0){
            $buttonSendAll.show();
        }

    };

    function getShortName(name) {
        if (typeof name != 'string') return '';
        var length = 28;
        if (name.length <= length) return name;

        return name.substr(0, length-3) + '...';
    }

    // tabs
    function cacheTab(mode, friends, hasMore, friendsCount) {
        if (!mode)  {
            mode = currMode;
        };
        var tab = cachedTabs[mode] || {friends: []};
        tab.offset = currOffset;
        tab.friends = tab.friends.concat(friends);
        tab.hasMore = hasMore;
        tab.friendsCount = friendsCount;
        cachedTabs[mode] = tab;
    };

    function initTabs(params) {
        $('.petTabList .petTabItem', $wrapper).click(function() {
            var $this = $(this);
            if ($this.hasClass('sel')) return;
            params.mode = $this.data('mode');
            if (cachedTabs[params.mode]) {
                var tab = cachedTabs[params.mode];
                loadTab(tab.friends, tab.offset);
                hasMoreFriends = tab.hasMore;
                friendsCount = tab.friendsCount;
                $('.petTabItem.sel', $wrapper).removeClass('sel');
                $this.addClass('sel');
                currMode = params.mode;
                return;
            }
            var requestParams = $.extend({}, params);
            if (requestParams.mode == 3 && !requestParams.sort) requestParams.sort = 3;
            renderRequest(requestParams).done(function(response) {
                $('.petTabItem.sel', $wrapper).removeClass('sel');
                $this.addClass('sel');
                hasMoreFriends = response.data.friendsNext;
                friendsCount = response.data.friendsCount;
                loadTab(response.data.friendsInfo);
                currMode = params.mode;
                cacheTab(params.mode, response.data.friendsInfo, hasMoreFriends, friendsCount);
            });
        });
    };

    function loadTab(friends, offset) {
        $friendList.empty();
        currOffset = offset || 0;
        if (friends.length && requestLeft) {
            cacheFriends(friends);
            for (var i=0; i<friends.length; i++) {
                addFriendToList(friends[i]);
            }
            friendsScroll.update();
            friendsScroll.scrollTo(0);
            $buttonSendAll.enable('click');
        }
        else {
            friendsScroll.update();
            $buttonSendAll.disable('click');
            $friendList.text('К сожалению, у тебя нет друзей в этой категории, либо ты исчерпал лимит запросов на сегодня');
        }
    }

    // картинка и описание
    function initRequestObj(params, notifParams) {
        var $requestObject = $('.requestObject', $wrapper);
        if(params.list) {
            var $scroll = $('<div>', {'class': 'requestObjectScroll'}).appendTo($requestObject),
                $scrollWrap = $('<div>', {'class': 'requestObjectScrollWrap'}).appendTo($scroll),
                $scrollContainer = $('<div>', {'class': 'requestObjectScrollContainer'}).appendTo($scrollWrap),
                $buttonPrev = $('<div class="scrollArrow left bgBlue h"><em></em></div>').appendTo($scroll),
                $buttonNext = $('<div class="scrollArrow right bgBlue h"><em></em></div>').appendTo($scroll),
                $item;

            //$scroll.append('<span class="buttonPrev h"><em></em></span>');

            for(i = 0; i < params.list.length; ++i) {
                $item = $('<div>', {'class': 'requestObjectScrollItem'}).appendTo($scrollContainer);
                putObject(params.list[i], $item);
            }

            APP.popup.one('show', function() {
                APP.baseScroll({
                    $wrap: $scrollWrap,
                    $container: $scrollContainer,
                    $buttonPrev: $buttonPrev,
                    $buttonNext: $buttonNext,
                    step: 220,
                    onPageUpdate: function(page) {
                        notifParams.returnMonthPrize = page;
                        var object = params.list[page-1];
                        if(object.title) {
                            $('.requestObjectTitle', $wrapper).text(object.title);
                        }
                    }
                });
            });
        } else {
            putObject(params, $requestObject);
        }

        function putObject(object, $wrapper) {
            if (object.img) {
                var img = '<img class="requestObjectImage" src="' + object.img + '"';
                if (object.width) { img += ' width="' + object.width + '"'; }
                if (object.height) { img += ' height="' + object.height + '"'; }
                img += '/>';
                $wrapper.append(img);
            }
            else if (object['class']) {
                $wrapper.append('<div class="requestIcon ' + object['class'] + '"></div>');
            }
            else if (object.swf) {
                if (typeof object.swf == 'string') object.swf = {swf: object.swf};
                var $swf = $('<div>', {'class': 'swf'})
                    .appendTo($wrapper)
                    .flash($.extend({
                        width: 80,
                        height: 80,
                        hasVersion: 10,
                        expressInstaller: staticDomain+'/swf/expressInstall.swf',
                        allowScriptAccess: 'always',
                        wmode: 'transparent',
                        menu: false
                    }, object.swf));
            }
            else if (object.html) {
                $wrapper.append(object.html);
            }

            if (object.tooltip) {
                $wrapper.tooltip({content: object.tooltip});
            }
        }

        if (params.caption) {
            $('.requestObjectCaption', $wrapper).text(params.caption);
        }
        if (params.title) {
            $('.requestObjectTitle', $wrapper).text(params.title);
        }
        if (params.description) {
            $('.requestObjectDescription', $wrapper).text(params.description);
        }
    };

    //Аяксы
    function renderRequest(params) {
        var dfd = $.Deferred();
        $.getJSON('/pet/request/render', params, function(response) {
            if (response.status == 'ok' || response.status == null) {
                if (
                    params.loadMore &&
                    response.data.friendsCount == 0 &&
                    response.data.restLimit > 0 &&
                    response.data.requestMode < modeAll
                ) {
                    params.mode = response.data.requestMode+1;
                    renderRequest(params).done(function(response) {
                        dfd.resolve(response);
                    });
                }
                else {
                    dfd.resolve(response);
                }
            }
            else {
                dfd.reject(response.error);
            }
        });
        return dfd.promise();
    };

    function sendRequest(appId, params, notifParams) {
        if (!appId) return false;
        if (!notifParams) notifParams = {};
        var ajaxParams = {app: appId, receiverIds: selectedFriends},
            dfd = $.Deferred();

        if (params.request) ajaxParams.request = params.request;
        if (notifParams.object) ajaxParams.object = notifParams.object;
        ajaxParams.custom = $.extend({}, notifParams);
        delete ajaxParams.custom.object;


        $.getJSON('/pet/request/send', ajaxParams, function(response) {
            if (response.status == 'ok' || response.status == null) {
                cachedTabs = {};
                dfd.resolve(ajaxParams, response);
            }
            else {
                dfd.reject(response.error);
            }
        });
        return dfd.promise();
    };

    function sendAll(appId, params, notifParams) {
        if (!appId) return false;
        if (!notifParams) notifParams = {};
        var ajaxParams = {app: appId},
            dfd = $.Deferred();

        if (params.request) ajaxParams.request = params.request;
        if (params.mode) ajaxParams.mode = params.mode;
        if (notifParams.object) ajaxParams.object = notifParams.object;
        ajaxParams.custom = $.extend({}, notifParams);
        delete ajaxParams.custom.object;

        $.getJSON('/pet/request/sendAll', ajaxParams, function(response) {
            if (response.status == 'ok' || response.status == null) {
                cachedTabs = {};
                dfd.resolve(ajaxParams, response);
            }
            else {
                dfd.reject(response.error);
            }
        });
        return dfd.promise();
    };
})();

/*pet top navigation scroll*/
(function(){
    APP.ready(function(){
        var $petTopNavScrollWrap = $('.petTopNavigationList',APP.dom.petTopNavigationContainer),
            $petTopScrollList = $('ul',$petTopNavScrollWrap),
            $petTopScrollItems = $('.petTopNavigationItem',$petTopNavScrollWrap),
            $prevArrow = $('.prevItem',APP.dom.petTopNavigationContainer),
            $nextArrow = $('.nextItem',APP.dom.petTopNavigationContainer);
        APP.petTopNavScroll = APP.baseScroll({
            $wrap: $petTopNavScrollWrap,
            $container: $petTopScrollList,
            $buttonPrev: $prevArrow,
            $buttonNext: $nextArrow,
            step: 400,
            scrolled: (('sessionStorage' in window && window['sessionStorage'] !== null && sessionStorage.getItem('petTopNavPage')) ? parseFloat(sessionStorage.getItem('petTopNavPage')) : 0)*400,
            scrollComplete: function(page) {
                if('sessionStorage' in window && window['sessionStorage'] !== null)
                    sessionStorage.setItem('petTopNavPage',page);
            }
        });
        $petTopScrollItems.one('click',function(){
            $petTopScrollItems.removeClass('selected');
            $(this).addClass('selected');
        });
    });
})();

(function(APP) {

    var $bubbles = $('<div>');
    APP.bubble = function(el, $content, params) {
        var $bubble = $('<div>',{'class':'petBubble' + (params.cssClass ? ' ' + params.cssClass : '')}),
            $tail = $('<div>',{'class':'tail'}).appendTo($bubble),
            $contentBlock = $('<div>',{'class':'content'}).appendTo($bubble),
            $btn = $(el),
            btnX = 0,
            btnY = 0,
            btnW = $btn.outerWidth(),
            bubbleWidth = 0,
            bubbleHeight = 0;

        $bubble.data('bubbleVisible',false);
        $contentBlock.append($content);
        $bubble.appendTo($('body'));

        bubbleWidth = $bubble.outerWidth();
        bubbleHeight = $bubble.height();

        $bubbles = $bubbles.add($bubble);

        $(el).click(function(e){
            btnX = $btn.offset().left;
            btnY = $btn.offset().top;
            e.stopPropagation();
            APP.trigger('pet_operations_doc_click');
            if($bubble.data('bubbleVisible')){
                $bubble.hide();
                $bubble.data('bubbleVisible',false);
            } else {
                hideAll();
                $bubble.data('bubbleVisible',true);
                $bubble.css({left:btnX,top:btnY - bubbleHeight - 60,'margin-left':((btnW - bubbleWidth)/2) + 'px',display:'block',opacity:0});
                $bubble.animate({'top':btnY - bubbleHeight - 30,opacity:1},200);
            }
        });
        $bubble.click(function(e){e.stopPropagation();});
        $('.item',$bubble).click(hideAll);
    };

    function hideAll() {
        $bubbles.hide();
        $bubbles.data('bubbleVisible',false);
    }
    APP.bind('bubble_doc_click',hideAll);
    $(document).click(function(){APP.trigger('bubble_doc_click');});
})(APP);

(function(APP){
    APP.toggleHeight = function(height,callback){
        if(typeof(height) != 'number' || height > 670)return;
        var $petWrap = $('#petAreaWrap');
        $petWrap.animate({height:height},300,function(){
            if(callback && $.isFunction(callback))callback();
        });
    };
    APP.petSpaceSupplyRequest = function(senderId){
        $.post('/pet/holiday/space/energySend',{ajax:1,senderId:senderId});
    };
    APP.petSpaceAviaryRequest = function(senderId,objectId){
        $.post('/pet/holiday/space/supplySend',{ajax:1,senderId:senderId,'object_id':objectId});
    };
})(APP);

// test1
(function(APP) {
    APP.starterPack = function() {
        if(pet.popup.isShow) {
            pet.popup.onClose = showPopup;
            pet.popup.close();
        } else {
            showPopup();
        }

        if (APP.currentPet && APP.currentPet.ownerId) {
            var jsStat = (new _jstat('Analytics', APP.currentPet.ownerId)).add('pet_first_aid_popup_show', 1).send();
        }

        function showPopup() {
            APP.popup.show({
                content: '<img src="'+staticDomain+'/app/pet/img/starterpack/popup.jpg" width="645" height="335" />'+
                '<div class="buttons" style=""><div class="button type2 buy">Купить сейчас</div></div>',
                title: 'Комплект первой помощи',
                'class': 'popupStarterpack',
                onShow: function() {
                    $('#popup .button.buy').click(function() {
                        fs.buy({
                            serviceId: 125,
                            params: {amount: 3000, first_aid: 1},
                            callback: function(isBuy, isNotMoney, newBalance, additionalInfo){
                                APP.popup.hide();

                                if (isBuy) {
                                    var amount = additionalInfo.amount,
                                        price = additionalInfo.price,
                                        bonus = additionalInfo.bonus,
                                        gift = additionalInfo.gift,
                                        params = {};

                                    addPetMoney(amount, true);
                                    APP.sounds.playSound('interface','buy');
                                    setTopCash(newBalance);

                                    fs.notify(fsLang.get('pet_fants_buyed'), function(){
                                        if(bonus && (APP.pages.current.name == "home" || APP.pages.current.name == "bank")) {
                                            params.bonus = bonus;
                                        }
                                        if(gift && data.gift != "") {
                                            pet.popup.data.push(['<h3 class="headerPopup">' + fsLang.get('pet_bonus_alert') + '</h3><div class="description"><p>' + fsLang.get('pet_bonus_fants_part1') + '</p><p>' + fsLang.get('pet_bonus_fants_part2', '{link}', '<a href="/pet/shoproom/#categoryId=myThings&thingId='+gift+'">', '{/link}', '</a>') + '</p></div>', "bonus"]);
                                            pet.popup.show();
                                        }
                                        APP.trigger("buyMoneyComplete", params);
                                    });

                                    $('#starterpackButton').animate({'left': '+=200px'} , 1000, function() { $(this).remove();});
                                } else if (isNotMoney != true) {
                                    fs.notify(fsLang.get('error_try'));
                                    APP.trigger("buyMoneyComplete");
                                }
                                buyPetMoneyProcess = false;
                            }
                        });
                    });
                }
            });
        }
    };
})(APP);

(function(APP) {
    APP.Paralax = function() {
        this.$wrap = null;
        this.wrapWidth = 0;
        this.$container = null;
        this.animationSpeed = 200;
        this.layers = [];
        this.startX = 0;
    }
    APP.Paralax.prototype = {
        init: function() {
            var T = this;
            this.wrapWidth = this.$wrap.width();
            this.containerWidth = this.$container.width();

            $('.petParalaxLayer',this.$wrap).each(function(){
                if($(this).data('layer')) {
                    T.layers.push($(this));
                }
            });

            this.layers.sort(function(a,b){
                return parseInt(a.data('layer'),100) - parseInt(b.data('layer'),10);
            });
            this.$container.bind('mousemove.paralax',function(){T.calcParalax();});
            $(window).bind('resize.paralax',function(){
                for(var i = 0,l = T.layers.length;i<l;i+=1){
                    var $layer = T.layers[i];
                    $layer.css({'margin-left':0});
                }
            });

        },
        destruct:function(){
            this.$container.unbind('mousemove.paralax');
            for(var i = 0,l = this.layers.length;i<l;i+=1){
                var $layer = this.layers[i];
                $layer.css({'margin-left':0});
            }
            $(window).unbind('resize.paralax');
        },
        calcParalax:function(){
            var containerOffset = this.$container.offset();
            this.containerWidth = this.$container.width();

            for(var i = 0,l = this.layers.length;i<l;i+=1){
                var $layer = this.layers[i],
                    layerIndex = parseInt($layer.data('layer'),10),
                    dm = fs.mouseX - containerOffset.left - this.containerWidth/2,
                    dw = (dm * (this.wrapWidth - this.containerWidth))/(this.containerWidth * layerIndex);
                $layer.css({'margin-left':-dw});
            }
        }
    };

    APP.paralax = function(params) {
        var paralax = new APP.Paralax();
        $.extend(paralax, params);
        paralax.init();
        return paralax;
    };
})(APP);


(function() {
    APP.Timer = function($el, sec, onComplete) {
        this.$el = $el;
        this.sec = sec;
        this.onComplete = onComplete;
    };

    APP.Timer.prototype = {
        start: function() {
            this.timeout = setInterval(this.tick.bind(this), 1000);
            this.tick();
        },
        stop: function() {
            clearInterval(this.timeout);
        },
        tick: function() {
            if(!this.sec || this.sec <= 0) {
                if(this.onComplete) {
                    this.onComplete();
                }
                this.stop();
                this.render();
            } else {
                this.render();
                this.sec--;
            }
        },
        render: function() {
            this.$el.html(APP.sec2time(this.sec));
        },
        bindToPage: function() {
            if(APP.pages.current) {
                APP.pages.current.one('close',function() {
                    clearInterval(this.timeout);
                }.bind(this));
            }
        }
    };

    APP.sec2time = function(sec) {
        var d = Math.floor(sec/86400),
            h = Math.floor((sec-d*86400)/3600);
        if(d) {
            return fsLang.plural(d, ['','%d день','%d дня','%d дней']) + ' '+h+' ч.';
        } else {
            return timeSmall(sec, true);
        }
    };
})();

(function() {
    var currentShownTooltip = null;

    APP.Tooltip = function(options) {
        _.extend(this, options);

        this.$target
            .bind('mousein.pet-tooltip', this.show.bind(this))
            .bind('mouseleave.pet-tooltip', this.hide.bind(this))/*
            .bind('click.pet-tooltip', this.hide.bind(this))*/;

        this.isVisible = false;
    };

    APP.Tooltip.prototype = {
        show: function() {
            if(currentShownTooltip) {
                currentShownTooltip.hide();
            }

            if(!this.$el) {
                this.$el = $('<div class="pet-tooltip"></div>');

                if(this['class']) {
                    this.$el.addClass('class');
                }

                this.$el
                    .append(this.$content)
                    .appendTo(document.body);
            } else {
                this.$el.appendTo(document.body);
            }

            this.$target.bind('mousemove.app_tooltip', this.move.bind(this));

            this.move();

            this.isVisible = true;

            currentShownTooltip = this;
        },
        move: function() {
            this.$el.css({
                'top': fs.mouseY+10+'px',
                'left': fs.mouseX+15+'px'
            });
        },
        hide: function() {
            this.$el.detach();
            this.$target.unbind('mousemove.pet-tooltip');
            this.isVisible = false;
            if(currentShownTooltip == this) {
                currentShownTooltip = null;
            }
        },
        destroy: function() {
            this.$el && this.$el.remove();
            this.$target.unbind('.pet-tooltip');
            this.isVisible = false;
        }
    };
})();

(function() {
    var pacman = APP.pacman = {};

    pacman.helpFriend = function(petId, matId, $notif){
        $.getJSON('/pet/street/helpHome/', {'ajax':1,'json':1,'pet':petId,'object':matId}, function(data){
            APP.petNotif.deleteNotif($notif, false);
            if (data.status == 'ok'){
                fs.notify(fsLang.get('pet_friends_helped'));
                $notif.find('.notifDesc').text('Ты помог своему другу в строительстве. Посмотри, что получилось.');
                $notif.find('.notifButton')
                    .text('Посмотреть')
                    .unbind('click')
                    .removeAttr('onclick')
                    .click(function () {
                        window.location = '/pet/street?info=1&id='+petId;
                    });
            } else {
                APP.petNotif.deleteNotif($notif);
            }
        });
    };

    pacman.notifShowGift = function (shopId, thingIds) {
        if ($.isArray(thingIds)) {
            thingIds = thingIds.join('_');
        }
        APP.pages.get('clothes_shop').open({shopId: shopId || 1}, {thingId: thingIds});
    };

    pacman.showReturnNotify = function (days, title) {
        if(days == 3) {
            APP.df.returnDays3();
        }
        $.get('/pet/display/returnPopup/', {ajax: 1, days: days}, function (resp) {
            if(APP.data.useDataFlowBuffer) {
                APP.df.popup(resp, 'returnAction day'+days+'popup', title);
                APP.popup.hide(); // закрываем попап нотификаций обязательно после вызова df.popup
            } else {
                APP.popup.hide();
                APP.popup.show({
                    content: resp,
                    cssClass: 'returnAction day'+days+'popup',
                    title: title
                });
            }
        });
    };

    pacman.socialAction = function(name, petClass) {
        if(APP.module('home').home) {
            APP.trigger('notify_start');
            APP.popup.hide();
            APP.animation.getGuestPetClassId = function() { return petClass };
            APP.animation.start(name, null, function() {
                APP.trigger('notify_finish');
            }, home.flash);
        }
    };

    pacman.helpCraftSupply = function(id, supplyId) {
        $.get('/pet/holiday/helpCraftSupply', {ajax: 1, pet_id: id, supply_id: supplyId}, function(resp) {});

        if(APP.module('home').home) {
            APP.module('home').ready(function() {
                this.home.icons.ready(function() {
                    var $block = $('#friendlyActions .actionsContainer').show();
                    var $ico = $('.icoSocAction.icoPos4', $block);
                    APP.arrow.show($ico[0] ? $ico : $block, 1000, function() {APP.arrow.hide();})
                });
            });
            APP.pages.get('home').open({petId: id});
        }
    };

    pacman.getPictureCraftItem = function() {};

    pacman.notifShowComment = function (commentId) {
        if(APP.module('home').home) {
            $petHomeEvents = $('#petHomeEvents');
            pageScrollAnimate($petHomeEvents.offset().top);
            $petHomeEvents.find('.tabs li:eq(1) a').click();
            home.one('feed_page_load', function () {
                setTimeout(function () {
                    pet.quest.arrow.show($petHomeEvents.find('#petEventsList li[data-id='+commentId+']'), 2000, function () {
                        pet.quest.arrow.hide();
                    });
                }, 1000);
            });
        }
    };
})();


/**
 * Объект для триггеров на различные акции внутри петовских приложений (дом, событие, тк).
 * Для создания нового типа, необходимо добавить константу в TYPES с нужным типом,
 * и в методе getTriggerIconPath - повесить на эту константу иконку.
 *
 * @author Valentin Dubrovsky
 * @global
 */
APP.triggers = {
    /**
     * Константы для триггеров
     * @enum {Number}
     */
    TYPES: {
        X2_BEAUTY_POINTS: 1,
        SALE_ON_PACKS_ENERGY: 2,
        X3_BEAUTY_POINTS: 'X3_BEAUTY_POINTS',
        X2_TOP_POINTS: 'X2_TOP_POINTS',
        X3_TOP_POINTS: 'X3_TOP_POINTS',
        SALE_ON_PACKS_CHEST: 'SALE_ON_PACKS_CHEST',
        SALE_ON_FURNITURE_COLLECTION: 'SALE_ON_FURNITURE_COLLECTION'
    },
    /**
     * Время после которого наступает финишный период
     * @const
     * @type {Number}
     */
    DEADLINE_PERIOD: 900,
    /**
     * Получние пути иконки для триггера.
     * @param type {APP.triggers.TYPES} - Тип триггера
     * @returns {string} - путь к иконке
     */
    getTriggerIconPath: function(type) {
        var self = this,
            iconPath = staticDomain + '/app/fs2pet/img/triggers/trigger-type-';

        switch (type) {
            case self.TYPES.X2_BEAUTY_POINTS:
                iconPath += 'x2-beauty-points.png';
                break;
            case self.TYPES.X3_BEAUTY_POINTS:
                iconPath += 'x3-beauty-points.png';
                break;
            case self.TYPES.X2_TOP_POINTS:
                iconPath += 'x2-top-points';
                break;
            case self.TYPES.X3_TOP_POINTS:
                iconPath += 'x3-top-points';
                break;
            case self.TYPES.SALE_ON_PACKS_ENERGY:
                iconPath += 'sale-on-energy.png';
                break;
            case self.TYPES.SALE_ON_PACKS_CHEST:
                iconPath += 'sale-on-chest';
                break;
            case self.TYPES.SALE_ON_FURNITURE_COLLECTION:
                iconPath += 'sale-on-furniture';
                break;
        }

        return iconPath;
    },
    /**
     * Инициализация нового триггера, метод показывает попап и блок с акцией внутри петовского окна
     * @param type {Number} - id триггера
     * @param type {APP.triggers.TYPES} - тип триггера
     * @param title {String} - заголовок триггера
     * @param time {Number} - время оставшееся до конца триггера
     * @param count {Number} - сколько раз действует акция
     */
    init: function(triggerId, type, title, time, count) {
        var self = this;

        self.setBusy(true);

        // Если пользователю раньше не показывался попап с этим триггером, то показываем, иначе сразу блок с триггером
        if (self.isNeedShowPopup(triggerId)) {
            // Делаем так, чтобы в след.раз попап не показался
            self.setDontNeedShowPopup(triggerId, time);

            // Показываем блок с триггером, только после закрытия попапа
            self.openTriggerPopup(type).then(function(){
                self.showTriggerBlock(title, time, count);
            });

        } else {
            self.showTriggerBlock(title, time, count);
        }
    },
    /**
     * Показать блок с триггером
     * @param title {String} - Название триггера
     * @param time {Number} - Оставшееся время в сек.
     * @param count {Number|null} - сколько раз действует акция
     * @param showOnlyArrow {boolean} - показать только стрелку
     */
    showTriggerBlock: function(title, time, count, showOnlyArrow, arrowClickCallback) {
        var self = this,
            isDeadline,
            $wrap = $('<div />', {'class': 'pet-trigger-wrap'}),
            $triggerBlock = $('<div />', {'class': 'pet-trigger-block'}),
            $title = $('<div />', {'class': 'pet-trigger-block__title'}).html(title),
            $timer = $('<div />', {'class': 'pet-trigger-block__timer'}).html(time),
            $timeAction = $('<div />', {'class': 'pet-trigger-block__time-action'}),
            $attentionSignalWrap = $('<div />', {'class': 'pet-trigger-attention-signal-wrap'}),
            $attentionSignal = $('<div />', {'class': 'pet-trigger-attention-signal'}),
            $arrowLeft = $('<div />', {'class': 'pet-trigger-block-arrow pet-trigger-icons trigger-arrows-left'}),
            $arrowRight = $('<div />', {'class': 'pet-trigger-block-arrow pet-trigger-icons trigger-arrows-right'}),
            $attentionSignalBlock = $('<div />', {'class': 'pet-trigger-block-attention  pet-trigger-icons trigger-attention-signal-v2'}),
            $attentionSignalImage = $('<img />').attr('src', staticDomain + '/app/fs2pet/img/trigger-signal.png');

        // Если времени осталось меньше чем 15 минут, то врубаем финишный режим
        isDeadline = time <= this.DEADLINE_PERIOD ? true : false;

        $attentionSignal.append($arrowRight);

        // Если включен финишный режим, то рядом со стрелочкой восклицательный знак
        if (isDeadline) {
            $attentionSignal.append($attentionSignalBlock);
        }

        if (count) {
            $timeAction.html('Действует ' + fsLang.plural(count, [null, '%d раз', '%d раза', '%d раз']));
        }

        if (!showOnlyArrow) {
            $wrap.toggle(function(){
                $wrap.addClass('pet-trigger-wrap--is-close');
                $arrowRight.remove();
                $attentionSignal.append($arrowLeft);
            }, function(){
                $wrap.removeClass('pet-trigger-wrap--is-close');
                $arrowLeft.remove();
                $attentionSignal.append($arrowRight);
            });
        } else {
            $wrap.click(function(){
                arrowClickCallback();
            })
        }

        if (!showOnlyArrow) {
            // После создания, спустя 3 секунды, закрываем блок.
            var closeTimeout = setTimeout(function(){
                $wrap.click();
            }, 3000);
        }

        $timer.timer(time, {callback: function(){
            // После конца таймера удаляем триггер, и перезагружаем страницу
            if (!showOnlyArrow) {
                self.remove(true);
            }
        }, step: function(){
            time--;

            // Каждую секунду проверяем, не вышла ли ация на финишный период
            if (!isDeadline && time <= self.DEADLINE_PERIOD) {
                isDeadline = true;
                $attentionSignal.append($attentionSignalBlock);
            }
        }});

        $attentionSignalWrap
            .append($attentionSignal);

        $triggerBlock
            .append($title)
            .append($timer);

        if (count) {
            $triggerBlock.append($timeAction);
        }

        if (!showOnlyArrow) {
            $wrap.append($triggerBlock);
        }
        $wrap.append($attentionSignalWrap);

        $wrap.appendTo('#petAreaWrap');
    },
    /**
     * Удаление блока текущего тригера
     * @param isNeedReload {Boolean} - Нужно ли после удаления триггера перезагрузить страницу
     */
    remove: function(isNeedReload) {
        this.setBusy(false);
        $('.pet-trigger-wrap').remove();

        /*if (isNeedReload) {
            APP.pages.current.refresh();
        }*/
    },
    /**
     * Включен ли уже какой то триггер
     * @returns {Boolean}
     */
    isBusy: function() {
        return this.isBusy;
    },
    /**
     * Проставляем флаг о том, что триггер уже занят
     * @param status {Boolean}
     */
    setBusy: function(status) {
        this.isBusy = status;
    },
    /**
     * Нужно ли показывать попап, опираемся на куку с id триггера
     * @param triggerId {Number} - ид триггера
     */
    isNeedShowPopup: function(triggerId) {
        var cookieValue = $.cookie('pet_dont_show_popup_for_trigger_' + triggerId);
        if (cookieValue) {
            return false;
        } else {
            return true;
        }
    },
    /**
     * Проставляем куку, чтобы не показывать попап в след раз.
     * @param triggerId {Number} - ид триггера
     * @param time {Number} - время до конца
     */
    setDontNeedShowPopup: function(triggerId, time) {
        $.cookie('pet_dont_show_popup_for_trigger_' + triggerId, 1, { path: '/pet', expires: new Date(new Date().getTime() + time * 1000) });
    },
    /**
     * Открытие триггерного попапа
     * @param type {APP.triggers.TYPES} - тип триггера
     * @returns {Promise}
     */
    openTriggerPopup: function(type) {
        var self = this,
            deffer = $.Deferred(),
            icon = this.getTriggerIconPath(type),
            $content = $('<div />', {'class': 'pet-trigger-popup'}),
            $title = $('<div />', {'class': 'pet-trigger-popup__title'}),
            $subtitle = $('<div />', {'class': 'pet-trigger-popup__subtitle'}).html('Только СЕЙЧАС вам доступна акция!'),
            $iconArea = $('<div />', {'class': 'pet-trigger-popup__icon-area'}),
            $icon = $('<img />').attr('src', icon),
            $description = $('<div />', {'class': 'pet-trigger-popup__description'}).html('Похоже, удача улыбается вам! Поспешите воспользоваться шансом!'),
            $button = $('<div />', {'class': 'petButton type3 get'}).html('Хорошо');

        $button.css({
            display: 'block',
            width: 215,
            margin: '10px auto'
        }).click(function(){
            APP.popup.hide();
        });

        $iconArea.append($icon);

        $content
            .append($title)
            .append($subtitle)
            .append($iconArea)
            .append($description)
            .append($button);

        APP.popup.show({
            content: $content,
            'class': 'pet-trigger-popup-wrap',
            onHide: function() {
                deffer.resolve();
            }
        });

        return deffer.promise();
    }
};

/**
 * Вернет шаблон собранный из темплейта с помощью undescore template
 * @param {String}          id                  - id dom элемента в котором лежит шаблон
 * @param {Object|Array}    [params]            - параметры, которые будут переданны в шаблонизатор
 * @param {Boolean}         [isJqueryObject]    - если указан, то вернется jquery объект
 * @returns {String|jQuery|HTMLElement}
 */
APP.templater = function(id, params, isJqueryObject) {
    var templateHelpers = {
        /**
         * Вернет html из подготовленого шаблона
         * @param {String} id - id dom элемента
         * @param {Object|Array} params - параметры запроса
         */
        getHtml: function(id, params) {
            var template = $('#' + id).html();

            params = params || {};

            return _.template(template, params);
        },
        /**
         * Вернет jQuery объект
         * @param id
         * @param params
         * @returns {*|jQuery|HTMLElement}
         */
        getJqueryObject: function(id, params) {
            var template = this.getHtml(id, params);

            return $(template);
        },
        /**
         * Проверит, если ли на данный момент в dom элемент с данным id
         * @param {String} id - id дом элемента
         * @returns {Boolean}
         */
        checkId: function(id) {
            var element = document.getElementById(id);

            return element ? true : false;
        }
    };

    if (!templateHelpers.checkId(id)) {
        throw new Error('template with id "' + id + '" is not defined');
    }

    if (!isJqueryObject) {
        return templateHelpers.getHtml(id,  params);
    } else {
        return templateHelpers.getJqueryObject(id,  params);
    }
}

$(function() {
    APP.init();
});

try{staticManager.done('app_fs2pet_base_js')}catch(e){}