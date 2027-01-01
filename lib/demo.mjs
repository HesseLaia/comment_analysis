export const demo = {
  "records": [
    {
      "id": "demo-01",
      "product": "DYMO 4XL",
      "rating": 1,
      "text": "trash. keeps stopping. prints label then prints 3 blanks and prints again and wastes paper. super annoying",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-02",
      "product": "DYMO 4XL",
      "rating": 1,
      "text": "Bought this in July and already the unit is dead, Amazon won't exchange it.  Stuck with an expensive Paperweight.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-03",
      "product": "Rollo USB",
      "rating": 1,
      "text": "Not compatible with UPS.com.  A wonky extension is available for the Chrome browser but it only prints on the old UPS website.  Don’t but this printer if your main intention is to print from UPS.com",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-04",
      "product": "Rollo USB",
      "rating": 1,
      "text": "it is very faint.<br />It's over after 10 sheets of paper.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-05",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "The worst printer ever wasn’t of time and money , it keeps printing blank labels. And it doesn’t adjust",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-06",
      "product": "MUNBYN P941",
      "rating": 2,
      "text": "I really want to love this printer, but so far, I'm very disappointed.  It's only printing half of my label.  Everything is set up and hooked up exactly as they instructed, but the bottom half of my label is blank.<br />Planning to return for another brand.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-07",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "The majority of these \"good\" reviews seem fabricated. My printer prints in extremely lightly making the barcodes un-scannable. I have reached out to customer support on multiple occasions, they said they would get back to me with a solution but never do. The printer is not worth the money.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    },
    {
      "id": "demo-08",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "Total crap…..sending back to amazon!",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。"
    }
  ],
  "results": [
    {
      "id": "demo-01",
      "product": "DYMO 4XL",
      "rating": 1,
      "text": "trash. keeps stopping. prints label then prints 3 blanks and prints again and wastes paper. super annoying",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "有效标签之间输出多张空白纸；打印反复中断",
      "issues": [
        {
          "category": "进纸定位与纸张适配",
          "problem": "有效标签之间输出多张空白纸",
          "evidence": "prints label then prints 3 blanks and prints again and wastes paper",
          "impact": "耗材浪费"
        },
        {
          "category": "设备可靠性与故障",
          "problem": "打印反复中断",
          "evidence": "keeps stopping",
          "impact": "使用受扰"
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "确认标签规格及校准步骤，再按对应型号指导排查空白标签。",
          "reason": "有效标签之间输出多张空白纸；打印反复中断",
          "verification": "标签规格与间隙类型；装纸与校准步骤；空白标签出现频率"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "标签规格与间隙类型",
        "装纸与校准步骤",
        "空白标签出现频率"
      ],
      "triage": {
        "category": "走纸与校准",
        "role": "客服",
        "kind": "needs_info",
        "reason": "先确认标签规格与校准条件，不能把空白纸直接归为硬件故障。"
      }
    },
    {
      "id": "demo-02",
      "product": "DYMO 4XL",
      "rating": 1,
      "text": "Bought this in July and already the unit is dead, Amazon won't exchange it.  Stuck with an expensive Paperweight.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "用户称七月购买后设备已失效。；用户称 Amazon 不予换货。",
      "issues": [
        {
          "category": "设备可靠性与故障",
          "problem": "用户称七月购买后设备已失效。",
          "evidence": "Bought this in July and already the unit is dead",
          "impact": "设备无法继续使用。"
        },
        {
          "category": "售后退换与支持",
          "problem": "用户称 Amazon 不予换货。",
          "evidence": "Amazon won't exchange it.",
          "impact": "用户认为无法解决失效设备问题。"
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "追问失效症状并核对订单及适用售后政策，再告知可选路径。",
          "reason": "用户称七月购买后设备已失效。；用户称 Amazon 不予换货。",
          "verification": "具体失效症状及供电状态；购买日期与订单信息；适用的历史保修与换货政策"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "具体失效症状及供电状态",
        "购买日期与订单信息",
        "适用的历史保修与换货政策"
      ],
      "triage": {
        "category": "耐用性与故障",
        "role": "客服",
        "kind": "needs_info",
        "reason": "需要失效症状及订单信息才能确定售后路径。"
      }
    },
    {
      "id": "demo-03",
      "product": "Rollo USB",
      "rating": 1,
      "text": "Not compatible with UPS.com.  A wonky extension is available for the Chrome browser but it only prints on the old UPS website.  Don’t but this printer if your main intention is to print from UPS.com",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "浏览器扩展不能适配用户使用的UPS网站版本",
      "issues": [
        {
          "category": "兼容性与功能预期",
          "problem": "浏览器扩展不能适配用户使用的UPS网站版本",
          "evidence": "it only prints on the old UPS website",
          "impact": "发货工作流受阻"
        }
      ],
      "actions": [
        {
          "role": "运营",
          "action": "核查历史商品页对 UPS 工作流的承诺，并对照当时的网站与扩展支持说明。",
          "reason": "浏览器扩展不能适配用户使用的UPS网站版本",
          "verification": "评论时期的 UPS 网站与扩展版本；历史商品页是否承诺该工作流"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "评论时期的 UPS 网站与扩展版本",
        "历史商品页是否承诺该工作流"
      ],
      "triage": {
        "category": "兼容性与功能预期",
        "role": "运营",
        "kind": "ready",
        "reason": "评论已指向 UPS 网站版本差异，可先核查历史宣传和支持说明。"
      }
    },
    {
      "id": "demo-04",
      "product": "Rollo USB",
      "rating": 1,
      "text": "it is very faint.<br />It's over after 10 sheets of paper.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "打印内容很浅",
      "issues": [
        {
          "category": "打印质量与清晰度",
          "problem": "打印内容很浅",
          "evidence": "it is very faint.",
          "impact": "具体后果未说明"
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "索取打印样张和浓度、速度、标签材质，再提供对应排查步骤。",
          "reason": "打印内容很浅",
          "verification": "打印样张及可读性；打印浓度与速度；标签材质与型号"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "打印样张及可读性",
        "打印浓度与速度",
        "标签材质与型号"
      ],
      "triage": {
        "category": "打印质量",
        "role": "客服",
        "kind": "needs_info",
        "reason": "浅色打印可有多种原因，先确认设置与材料。"
      }
    },
    {
      "id": "demo-05",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "The worst printer ever wasn’t of time and money , it keeps printing blank labels. And it doesn’t adjust",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "持续输出空白标签且不能调整",
      "issues": [
        {
          "category": "进纸定位与纸张适配",
          "problem": "持续输出空白标签且不能调整",
          "evidence": "it keeps printing blank labels.",
          "impact": ""
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "确认原文件、标签规格及校准过程，区分空白文件与走纸相关现象。",
          "reason": "持续输出空白标签且不能调整",
          "verification": "原始标签文件是否正常；标签规格与页面尺寸；装纸和校准步骤"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "原始标签文件是否正常",
        "标签规格与页面尺寸",
        "装纸和校准步骤"
      ],
      "triage": {
        "category": "走纸与校准",
        "role": "客服",
        "kind": "needs_info",
        "reason": "连续空白输出需结合文件与校准条件定位。"
      }
    },
    {
      "id": "demo-06",
      "product": "MUNBYN P941",
      "rating": 2,
      "text": "I really want to love this printer, but so far, I'm very disappointed.  It's only printing half of my label.  Everything is set up and hooked up exactly as they instructed, but the bottom half of my label is blank.<br />Planning to return for another brand.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "标签只打印一半，下半部为空白。",
      "issues": [
        {
          "category": "打印质量与清晰度",
          "problem": "标签只打印一半，下半部为空白。",
          "evidence": "It's only printing half of my label.  Everything is set up and hooked up exactly as they instructed, but the bottom half of my label is blank.",
          "impact": "计划退货换其他品牌。"
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "对照原文件、页面尺寸与缩放设置，再用测试页核查半张空白现象。",
          "reason": "标签只打印一半，下半部为空白。",
          "verification": "原始文件与输出样张；页面尺寸、缩放与方向；测试页是否同样缺失"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "原始文件与输出样张",
        "页面尺寸、缩放与方向",
        "测试页是否同样缺失"
      ],
      "triage": {
        "category": "打印质量",
        "role": "客服",
        "kind": "needs_info",
        "reason": "半张空白不等于打印头损坏，先对照文件与尺寸。"
      }
    },
    {
      "id": "demo-07",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "The majority of these \"good\" reviews seem fabricated. My printer prints in extremely lightly making the barcodes un-scannable. I have reached out to customer support on multiple occasions, they said they would get back to me with a solution but never do. The printer is not worth the money.",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "analyzed",
      "summary": "打印颜色过浅，用户报告条码无法扫描。；多次联系后，客服承诺给出方案但用户未收到后续回复。",
      "issues": [
        {
          "category": "打印质量与清晰度",
          "problem": "打印颜色过浅，用户报告条码无法扫描。",
          "evidence": "My printer prints in extremely lightly making the barcodes un-scannable.",
          "impact": "条码无法扫描。"
        },
        {
          "category": "售后退换与支持",
          "problem": "多次联系后，客服承诺给出方案但用户未收到后续回复。",
          "evidence": "I have reached out to customer support on multiple occasions, they said they would get back to me with a solution but never do.",
          "impact": "问题未获得承诺的后续处理。"
        }
      ],
      "actions": [
        {
          "role": "客服",
          "action": "查找此前未完成的支持记录并安排明确跟进，同时收集无法扫描的标签样张。",
          "reason": "打印颜色过浅，用户报告条码无法扫描。；多次联系后，客服承诺给出方案但用户未收到后续回复。",
          "verification": "此前联系与承诺跟进记录；实际样张、扫描结果及打印设置"
        }
      ],
      "reply_draft": "您好，已记录您反馈的问题。为进一步排查，请补充设备型号、系统版本和标签规格，以及出现问题时的照片或报错信息。我们会根据核实结果提供后续处理建议。",
      "missing_info": [
        "此前联系与承诺跟进记录",
        "实际样张、扫描结果及打印设置"
      ],
      "triage": {
        "category": "打印质量",
        "role": "客服",
        "kind": "ready",
        "reason": "可先跟进此前未完成的支持请求，同时收集影响扫描的样张。"
      }
    },
    {
      "id": "demo-08",
      "product": "MUNBYN P941",
      "rating": 1,
      "text": "Total crap…..sending back to amazon!",
      "context": "USB 连接、4×6 直热物流标签打印机；其他支持范围需按历史版本核实。",
      "status": "insufficient",
      "summary": "评论缺少可定位的问题信息，暂不生成改进建议。",
      "issues": [],
      "actions": [],
      "reply_draft": "您好，为便于帮您排查，请补充具体异常、设备型号和已尝试的操作。",
      "missing_info": [
        "具体异常现象",
        "使用场景及发生步骤"
      ],
      "triage": {
        "category": "其他",
        "role": "客服",
        "kind": "needs_info",
        "reason": "只有负面态度和退货意向，先追问具体异常。"
      }
    }
  ]
};
