const puppeteer = require('puppeteer'); // v23.0.0 or later

(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    const timeout = 5000;
    page.setDefaultTimeout(timeout);

    {
        const targetPage = page;
        await targetPage.setViewport({
            width: 978,
            height: 749
        })
    }
    {
        const targetPage = page;
        await targetPage.goto('https://www.google.com/search?q=lakepark+golf&oq=lakepark+golf&gs_lcrp=EgZjaHJvbWUqCggAEAAY4wIYgAQyCggAEAAY4wIYgAQyDQgBEC4YrwEYxwEYgAQyBggCEEUYOzIKCAMQRRgWGB4YOzIICAQQABgWGB4yCAgFEAAYFhgeMgYIBhBFGDwyBggHEEUYPNIBCDc1MzBqMGo0qAIBsAIB8QWkcrra0Uhvx_EFpHK62tFIb8c&sourceid=chrome&ie=UTF-8');
    }
    {
        const targetPage = page;
        const promises = [];
        const startWaitingForEvents = () => {
            promises.push(targetPage.waitForNavigation());
        }
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Lewisville, TX Golf | Lake Park Golf Course)'),
            targetPage.locator('#_jbFzaebJKrCoptQP6pPtoAo_128'),
            targetPage.locator('::-p-xpath(//*[@id=\\"_jbFzaebJKrCoptQP6pPtoAo_128\\"])'),
            targetPage.locator(':scope >>> #_jbFzaebJKrCoptQP6pPtoAo_128'),
            targetPage.locator('::-p-text(Lewisville, TX Golf)')
        ])
            .setTimeout(timeout)
            .on('action', () => startWaitingForEvents())
            .click({
              offset: {
                x: 177.54166412353516,
                y: 20.06768798828125,
              },
            });
        await Promise.all(promises);
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.elementor-element-316dcd0 span > span'),
            targetPage.locator('::-p-xpath(//*[@id=\\"post-13\\"]/div/div/section[1]/div[3]/div[2]/div/section/div/div/div/div[1]/div/div/a/span/span)'),
            targetPage.locator(':scope >>> div.elementor-element-316dcd0 span > span'),
            targetPage.locator('::-p-text(book a tee time)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 69.1171875,
                y: 16,
              },
            });
    }
    {
        const targetPage = page;
        await targetPage.goto('https://lakeparkpp.ezlinksgolf.com/index.html?__cf_chl_rt_tk=mwN7AENIL6GWPSlEF66p3Gt83PSzForfmhq28Dk9Tp4-1769189796-1.0.1.1-o5K9Wn24vt14aOrMwAWtE3KSVb_8fG4iBQuLnqEJmdM#/search?utm_source=google&utm_medium=organic&_ga=2.227046237.1379407280.1676027386-306503483.1676027386');
    }
    {
        const target = await browser.waitForTarget(t => t.url() === 'https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b/turnstile/f/ov2/av0/rch/ja7yo/0x4AAAAAAAAjq6WYeRDKmebM/light/fbE/new/normal?lang=auto', { timeout });
        const targetPage = await target.page();
        targetPage.setDefaultTimeout(timeout);
        await puppeteer.Locator.race([
            targetPage.locator('body'),
            targetPage.locator('::-p-xpath(/html/body)'),
            targetPage.locator(':scope >>> body')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 124,
                y: 31,
              },
            });
    }
    {
        const target = await browser.waitForTarget(t => t.url() === 'https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b/turnstile/f/ov2/av0/rch/ja7yo/0x4AAAAAAAAjq6WYeRDKmebM/light/fbE/new/normal?lang=auto', { timeout });
        const targetPage = await target.page();
        targetPage.setDefaultTimeout(timeout);
        await puppeteer.Locator.race([
            targetPage.locator('body'),
            targetPage.locator('::-p-xpath(/html/body)'),
            targetPage.locator(':scope >>> body')
        ])
            .setTimeout(timeout)
            .fill('');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Enter Date) >>>> ::-p-aria([role=\\"generic\\"])'),
            targetPage.locator('li:nth-of-type(1) i'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div/div/div/div[2]/div[2]/form/div/ul/li[1]/div[2]/label/i)'),
            targetPage.locator(':scope >>> li:nth-of-type(1) i')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 3,
                y: 8.1875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(31[role=\\"link\\"])'),
            targetPage.locator('tr:nth-of-type(5) > td:nth-of-type(7) > a'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/table/tbody/tr[5]/td[7]/a)'),
            targetPage.locator(':scope >>> tr:nth-of-type(5) > td:nth-of-type(7) > a')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 19.046875,
                y: 14.9921875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Enter Players)'),
            targetPage.locator('#pc'),
            targetPage.locator('::-p-xpath(//*[@id=\\"pc\\"])'),
            targetPage.locator(':scope >>> #pc'),
            targetPage.locator('::-p-text(string:2)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 75.5,
                y: 8.09375,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Enter Players)'),
            targetPage.locator('#pc'),
            targetPage.locator('::-p-xpath(//*[@id=\\"pc\\"])'),
            targetPage.locator(':scope >>> #pc'),
            targetPage.locator('::-p-text(string:2)')
        ])
            .setTimeout(timeout)
            .fill('string:4');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('li.ng-scope li:nth-of-type(1) label'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div/div/div/div[2]/div[2]/form/div/ul/li[4]/div/ul/li[1]/div/div[2]/label)'),
            targetPage.locator(':scope >>> li.ng-scope li:nth-of-type(1) label'),
            targetPage.locator('::-p-text(Lake Park Championship 18 \\(6)')
        ])
            .setTimeout(timeout)
            .click({
              delay: 384.60000002384186,
              offset: {
                x: 216.90625,
                y: 9.5078125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Search)'),
            targetPage.locator('button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div/div/div/div[2]/div[2]/form/div/div/div/button)'),
            targetPage.locator(':scope >>> button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 65.5,
                y: 24.7265625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(01/31/2026[role=\\"textbox\\"])'),
            targetPage.locator('#pickerDate'),
            targetPage.locator('::-p-xpath(//*[@id=\\"pickerDate\\"])'),
            targetPage.locator(':scope >>> #pickerDate')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 144.5,
                y: 14.078125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(30[role=\\"link\\"])'),
            targetPage.locator('tr:nth-of-type(5) > td:nth-of-type(6) > a'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/table/tbody/tr[5]/td[6]/a)'),
            targetPage.locator(':scope >>> tr:nth-of-type(5) > td:nth-of-type(6) > a')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 10.71875,
                y: 13.3828125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(01/30/2026[role=\\"textbox\\"])'),
            targetPage.locator('#pickerDate'),
            targetPage.locator('::-p-xpath(//*[@id=\\"pickerDate\\"])'),
            targetPage.locator(':scope >>> #pickerDate')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 120.5,
                y: 18.078125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(29[role=\\"cell\\"])'),
            targetPage.locator('tr:nth-of-type(5) > td:nth-of-type(5)'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/table/tbody/tr[5]/td[5])'),
            targetPage.locator(':scope >>> tr:nth-of-type(5) > td:nth-of-type(5)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 0.0078125,
                y: 13.3828125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(01/29/2026[role=\\"textbox\\"])'),
            targetPage.locator('#pickerDate'),
            targetPage.locator('::-p-xpath(//*[@id=\\"pickerDate\\"])'),
            targetPage.locator(':scope >>> #pickerDate')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 123.5,
                y: 16.078125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(24[role=\\"link\\"])'),
            targetPage.locator('tr:nth-of-type(4) > td:nth-of-type(7) > a'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/table/tbody/tr[4]/td[7]/a)'),
            targetPage.locator(':scope >>> tr:nth-of-type(4) > td:nth-of-type(7) > a')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 26.046875,
                y: 13.1640625,
              },
            });
    }

    await browser.close();

})().catch(err => {
    console.error(err);
    process.exit(1);
});
