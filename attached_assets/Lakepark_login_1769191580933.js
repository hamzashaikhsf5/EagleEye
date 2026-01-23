const puppeteer = require('puppeteer'); // v23.0.0 or later

(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    const timeout = 5000;
    page.setDefaultTimeout(timeout);

    {
        const targetPage = page;
        await targetPage.setViewport({
            width: 881,
            height: 778
        })
    }
    {
        const targetPage = page;
        await targetPage.goto('chrome://new-tab-page/');
    }
    {
        const targetPage = page;
        await targetPage.goto('https://lakeparkpp.ezlinksgolf.com/index.html#/search');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria( ­)'),
            targetPage.locator('#dateInput'),
            targetPage.locator('::-p-xpath(//*[@id=\\"dateInput\\"])'),
            targetPage.locator(':scope >>> #dateInput'),
            targetPage.locator('::-p-text(11/30/2025)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 228.5,
                y: 15.6875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('select.ui-datepicker-month'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/div/div/select[1])'),
            targetPage.locator(':scope >>> select.ui-datepicker-month')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 81,
                y: 16.09375,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('select.ui-datepicker-month'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/div/div/select[1])'),
            targetPage.locator(':scope >>> select.ui-datepicker-month')
        ])
            .setTimeout(timeout)
            .fill('11');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(2[role=\\"link\\"])'),
            targetPage.locator('tr:nth-of-type(1) > td:nth-of-type(3) > a'),
            targetPage.locator('::-p-xpath(//*[@id=\\"ui-datepicker-div\\"]/table/tbody/tr[1]/td[3]/a)'),
            targetPage.locator(':scope >>> tr:nth-of-type(1) > td:nth-of-type(3) > a')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 17.1640625,
                y: 7.1171875,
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
                x: 42.5,
                y: 26.09375,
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
              offset: {
                x: 236.90625,
                y: 3.5078125,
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
                x: 43.5,
                y: 12.7265625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('li:nth-of-type(1) button'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div/div[1]/div[2]/div/div[2]/div/ul/li[1]/div[3]/button)'),
            targetPage.locator(':scope >>> li:nth-of-type(1) button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 63,
                y: 18.4765625,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Public Carts Available - Rental Fee at Check In 1-4 $28.00) >>>> ::-p-aria([role=\\"paragraph\\"])'),
            targetPage.locator('uib-accordion > div > div:nth-of-type(2) p'),
            targetPage.locator('::-p-xpath(/html/body/div[1]/div/div/div/div[2]/uib-accordion/div/div[2]/div[1]/h4/div/span/div/div/div[1]/p)'),
            targetPage.locator(':scope >>> uib-accordion > div > div:nth-of-type(2) p')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 223.5,
                y: 17.1171875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(CONTINUE)'),
            targetPage.locator('div.panel-open button'),
            targetPage.locator('::-p-xpath(//*[@id=\\"addToCartBtn\\"])'),
            targetPage.locator(':scope >>> div.panel-open button')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 73.7421875,
                y: 12.1328125,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Enter User Name)'),
            targetPage.locator('form > div:nth-of-type(1) input'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div[2]/div[1]/div[1]/div/div/div[2]/form/div[1]/div[2]/input)'),
            targetPage.locator(':scope >>> form > div:nth-of-type(1) input')
        ])
            .setTimeout(timeout)
            .fill('hamzashaikh1234');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Tab');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Tab');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(Enter Password)'),
            targetPage.locator('form > div:nth-of-type(2) input'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div[2]/div[1]/div[1]/div/div/div[2]/form/div[2]/div[2]/input)'),
            targetPage.locator(':scope >>> form > div:nth-of-type(2) input')
        ])
            .setTimeout(timeout)
            .fill('Livestabl1');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.down('Enter');
    }
    {
        const targetPage = page;
        await targetPage.keyboard.up('Enter');
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('div.col-xs-8'),
            targetPage.locator('::-p-xpath(/html/body/div[3]/div[2]/div[2]/ui-view/div/form/div[5]/div[2])'),
            targetPage.locator(':scope >>> div.col-xs-8')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 432.5078125,
                y: 48.9296875,
              },
            });
    }
    {
        const targetPage = page;
        await puppeteer.Locator.race([
            targetPage.locator('::-p-aria(CONTINUE)'),
            targetPage.locator('#buyTeeTime'),
            targetPage.locator('::-p-xpath(//*[@id=\\"buyTeeTime\\"])'),
            targetPage.locator(':scope >>> #buyTeeTime'),
            targetPage.locator('::-p-text(Continue)')
        ])
            .setTimeout(timeout)
            .click({
              offset: {
                x: 64.9921875,
                y: 30.9296875,
              },
            });
    }

    await browser.close();

})().catch(err => {
    console.error(err);
    process.exit(1);
});
