# Code Citations

## License: GPL-3.0
https://github.com/cogentParadigm/Starbug/blob/bac38e92b8f775eb82d02a7ffd48328e3ea59961/modules/devices/public/js/sw/Manager.js

```
}

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
```


## License: GPL-2.0
https://github.com/phpbb/phpbb/blob/70d61a4e914438e6c5d661b48cceedb03c57c33c/phpBB/assets/javascript/webpush.js

```
}

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
```


## License: GPL-3.0
https://github.com/akc42/football-mobile/blob/35ca9276fec12bcaddb0d8c8637160517db4adf8/supporting/pushnotifactionsnippets.js

```
}

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
```


## License: unknown
https://github.com/namduongkh/mvhn/blob/bfd37bea8a0854da3928bd28cbd535db50569d2e/app/plugins/socket/views/js/services/web_push_service.js

```
}

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
```

