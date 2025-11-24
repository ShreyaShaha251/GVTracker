sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/Dialog",
  "sap/m/Button",
  "sap/m/Text",
  "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
  "sap/m/ColumnListItem",
  "sap/ui/core/BusyIndicator",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageBox",
  "sap/m/Label",
  "sap/m/Input"
], function (
  Controller, MessageToast, Filter, FilterOperator, Dialog, Button, Text,
  ValueHelpDialog, ColumnListItem, BusyIndicator, JSONModel, MessageBox, Label, Input
) {
  "use strict";

  return Controller.extend("gvtracker.gvtracker.controller.CustomerGiftIssuetoCustomerActivityCREATEScreen", {
    onInit: function () {
      const oView = this.getView();
      const oModel = this.getOwnerComponent().getModel();
      const oMallModel = this.getOwnerComponent().getModel("mallModel");
      oView.setModel(oModel);
      this.getView().setModel(new JSONModel({}), "SelectedCustomer");
      this.getView().setModel(new JSONModel({ countdown: 0, sending: false, verified: false }), "OtpState");
      this.getView().setModel(new JSONModel({ items: [] }), "giftModel");
      this._selectedPlant = null;
      oModel.read("/ShoppingMallSet", {
        success: (d) => {
          const mall = d.results && d.results[0];
          if (mall && oMallModel) {
            oMallModel.setData({
              MallName: `${mall.Plant} - ${mall.Name}`,
              MallPlant: mall.Plant,
              UserId: mall.UserId,
              UserName: mall.UserName
            });
            this._selectedPlant = mall.Plant;
          }
        },
        error: (e) => console.error("Mall read failed:", e)
      });
      this._aAllMobiles = [];
      oModel.read("/CustMobileSet", {
        success: (d) => { this._aAllMobiles = (d.results || []).map(c => c.MobileNo); },
        error: (e) => console.error("Failed to load mobiles:", e)
      });
      this._csrfToken = null;
      this._attachResponses = [];
      const oTable = this.byId("idGiftTable");
      if (oTable && oTable.attachUpdateFinished) {
        oTable.attachUpdateFinished(this._onGiftTableUpdated.bind(this));
      }
      setTimeout(() => this._onGiftTableUpdated(), 300);
    },

    formatCurrentDate: function () { return new Date().toISOString().split('T')[0]; },
    formatExpiryDate: function (sDate) {
      if (!sDate) return "";
      try {
        const oDate = new Date(sDate);
        const mm = String(oDate.getMonth() + 1).padStart(2, '0');
        const dd = String(oDate.getDate()).padStart(2, '0');
        const yyyy = oDate.getFullYear();
        return `${mm}/${dd}/${yyyy}`;
      } catch (e) { return sDate; }
    },

    _createVHD: function (title, key, desc, path, columns, fnOk, oModel) {
      const that = this;
      const oVHD = new sap.ui.comp.valuehelpdialog.ValueHelpDialog({
        title: title,
        key: key,
        descriptionKey: desc,
        supportMultiselect: false,
        ok: function (oEvent) {
          const aTokens = oEvent.getParameter("tokens") || [];
          try {
            const oTable = oVHD.getTable();
            let oSelectedItem, oCtx;
            if (oTable.getSelectedItem) {
              oSelectedItem = oTable.getSelectedItem();
              if (oSelectedItem) oCtx = oSelectedItem.getBindingContext();
            }
            if (oTable.getSelectedIndex && oTable.getSelectedIndex() >= 0) {
              const index = oTable.getSelectedIndex();
              oCtx = oTable.getContextByIndex(index);
            }
            if (aTokens.length && oCtx) {
              aTokens[0].data("row", oCtx.getObject());
            }
          } catch (e) {
            console.warn("VHD row attach failed:", e);
          }
          fnOk.call(that, aTokens);
          oVHD.close();
        },
        cancel: function () {
          oVHD.close();
        }});
      oVHD.setModel(oModel);
      const oTable = oVHD.getTable();
      if (oTable.bindItems) {
        columns.forEach(col => {
          oTable.addColumn(new sap.m.Column({
            header: new sap.m.Label({ text: col.label })
          }));
        });
        oTable.bindItems({
          path: path,
          template: new sap.m.ColumnListItem({
            cells: columns.map(col => new sap.m.Text({ text: col.field }))
          })
        });
      }
      else if (oTable.bindRows) {
        columns.forEach(col => {
          oTable.addColumn(
            new sap.ui.table.Column({
              label: new sap.m.Label({ text: col.label }),
              template: new sap.m.Text({ text: col.field })
            })
          );
        });
        oTable.bindRows(path);
      } oVHD.update();return oVHD;
    },

    onCampaignValueHelp: function (oEvent) {
      const oInput = oEvent.getSource();
      const oModel = this.getView().getModel();
      if (!this._oCampaignVHD) {
        this._oCampaignVHD = this._createVHD(
          "Select Campaign",
          "Campaign",
          "Campaign",
          "/MallCampaignSet",
          [
            { label: "Campaign", field: "{Campaign}" },
            { label: "Description", field: "{Description}" }
          ],
          (tokens) => {
            if (tokens.length) {
              const row = tokens[0].data("row");
              oInput.setValue(row.Campaign);
            } }, oModel
        );}
      this._oCampaignVHD.open();
    },

    onCustomerMobileValueHelp: function (oEvent) {
      const oInput = oEvent.getSource(), oModel = this.getView().getModel();
      if (!this._oCustVHD) {
        this._oCustVHD = this._createVHD('Select Customer', 'MobileNo', 'CustName', '/CustMobileSet', [
          { label: 'Mobile No', field: '{MobileNo}' }, { label: 'Customer Name', field: '{CustName}' }, { label: 'Customer Email', field: '{CustEmail}' }
        ], (tokens) => {
          if (tokens && tokens.length) {
            const oToken = tokens[0];
            const rowData = oToken.data('row') || {};
            oInput.setValue(oToken.getKey());
            const oSelModel = this.getView().getModel('SelectedCustomer');
            oSelModel.setProperty('/Mobile', oToken.getKey());
            oSelModel.setProperty('/Email', rowData.CustEmail || rowData.Email || '');
            oSelModel.setProperty('/Name', rowData.CustName || '');
          }
        }, oModel);
      }
      this._oCustVHD.open();
    },


    _generateOTP: function () { return Math.floor(100000 + Math.random() * 900000).toString(); },
    _sendSMS: function (mobile, otp) {
      return fetch('https://dashboard.preoss.in/otp/sendpreossotp.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer_phone_number: mobile, otp: otp })
      }).then(response => response.json().catch(() => ({ status: response.status })));
    },
    _sendEmail: function (email, otp) {
      const payload = { RecEmail: email, EmailContent: `Please enter OTP ${otp} for confirmation`, EmailSub: 'OTP for Confirmation' };
      return new Promise((resolve, reject) => { this.getView().getModel().create('/SendEmailSet', payload, { success: resolve, error: reject }); });
    },
    _sendWhatsApp: function (mobile, otp) {
      const oModel = this.getView().getModel();
      const plant = this.getOwnerComponent().getModel('mallModel').getProperty('/MallPlant') || '';
      const payload = { ContactNo: mobile, OtpNo: otp, Plant: plant };
      return new Promise((resolve, reject) => { oModel.create('/WhatsappOtpSet', payload, { success: resolve, error: reject }); });
    },

    _startCountdown: function () {
      const oOtpState = this.getView().getModel('OtpState');
      const oTimerText = this.byId('idOtpTimerText');
      let seconds = 60; oOtpState.setProperty('/countdown', seconds); oOtpState.setProperty('/sending', true);
      const oSendBtn = this.byId('idSendOtpBtn'); if (oSendBtn) oSendBtn.setEnabled(false);
      if (oTimerText) oTimerText.setText(`Resend OTP in ${seconds}s`).setVisible(true);
      if (this._otpInterval) clearInterval(this._otpInterval);
      this._otpInterval = setInterval(() => {
        seconds--; oOtpState.setProperty('/countdown', seconds);
        if (oTimerText) oTimerText.setText(seconds > 0 ? `Resend OTP in ${seconds}s` : '');
        if (seconds <= 0) { clearInterval(this._otpInterval); this._otpInterval = null; oOtpState.setProperty('/sending', false); if (oSendBtn) oSendBtn.setEnabled(true); }
      }, 1000);
    },

    onSendOTP: async function () {
      const oSel = this.getView().getModel('SelectedCustomer');
      const sMobile = (this.byId('idCustomerMobile') && this.byId('idCustomerMobile').getValue && this.byId('idCustomerMobile').getValue().trim()) || oSel.getProperty('/Mobile');
      const sEmail = oSel.getProperty('/Email');
      if (!this._isFormValid()) return;
      if (!sMobile) { MessageToast.show('Please select mobile number.'); return; }
      if (!sEmail) { MessageToast.show('Customer email not found for selected mobile.'); return; }
      const sOtp = this._generateOTP(); BusyIndicator.show(0);
      try {
        const smsRes = await this._sendSMS(sMobile, sOtp);
        console.log('SMS response:', smsRes);
        await this._sendEmail(sEmail, sOtp); await this._sendWhatsApp(sMobile, sOtp);
        oSel.setProperty('/LastOtp', sOtp); oSel.setProperty('/OtpVerified', false); this._startCountdown(); MessageToast.show('OTP sent successfully (SMS, Email, WhatsApp).');
      } catch (err) { console.error('OTP send error:', err); MessageBox.error('Failed to send OTP. See console for details.'); }
      finally { BusyIndicator.hide(); }
    },

    onVerifyOTP: function () {
      const oSel = this.getView().getModel('SelectedCustomer'); const oOtpState = this.getView().getModel('OtpState');
      const sEnteredOtp = this.byId('idOtpInput')?.getValue()?.trim(); const sGeneratedOtp = oSel.getProperty('/LastOtp');
      if (!sEnteredOtp) { MessageToast.show('Please enter OTP.'); return; }
      if (!sGeneratedOtp) { MessageToast.show('Please send OTP first.'); return; }
      if (sEnteredOtp === sGeneratedOtp) {
        MessageToast.show('OTP verified successfully!'); oSel.setProperty('/OtpVerified', true); oOtpState.setProperty('/verified', true);
        this.byId('idOtpInput')?.setEditable(false); this.byId('idVerifyOtpBtn')?.setEnabled(false); this.byId('idSendOtpBtn')?.setEnabled(false);
        this.byId('idOtpVerifiedBtn')?.setVisible(true); if (this._otpInterval) { clearInterval(this._otpInterval); this._otpInterval = null; }
        oOtpState.setProperty('/countdown', 0); oOtpState.setProperty('/sending', false);
      } else { MessageToast.show('Invalid OTP. Please try again.'); }
    },

    _isFormValid: function () {
      const sMobile = this.byId('idCustomerMobile')?.getValue()?.trim();
      const sCseName = this.byId('idCseUserName')?.getValue()?.trim();
      const sCampaign = this.byId('idCampaignInput')?.getValue()?.trim();
      const oGiftTable = this.byId('idGiftTable');
      const globalBillModel = this.getOwnerComponent().getModel("globalBillModel");
      const CustomerBills = globalBillModel?.getData()?.CustomerBills || [];
      if (!sMobile) { MessageToast.show('Please select Customer Mobile.'); return false; }
      if (!sCseName) { MessageToast.show('Please enter CSE User Name.'); return false; }
      if (!sCampaign) { MessageToast.show('Please select Campaign.'); return false; }
      let giftValid = false;
      if (oGiftTable) {
        const aItems = oGiftTable.getItems();
        for (let item of aItems) {
          const cells = item.getCells();
          const issueQty = parseFloat(cells[4]?.getValue?.() || 0);
          const stock = parseFloat(cells[2]?.getText?.() || 0);
          if (issueQty > 0 && issueQty <= stock) {
            giftValid = true;
            break;
          }
        }
      }
      if (!giftValid) { MessageToast.show('Please enter valid Issue Qty for at least one Gift Item.'); return false; }
      if (CustomerBills.length === 0) { MessageToast.show('Please upload at least one Customer Bill.'); return false; }
      return true;
    },


    _onGiftTableUpdated: function () {
      const oTable = this.byId('idGiftTable'); if (!oTable) return;
      oTable.getItems().forEach(oItem => {
        const aCells = oItem.getCells();
        const sMat = aCells[0]?.getText?.() || ''; const sDesc = aCells[1]?.getText?.() || '';
        const oStock = aCells[2]; const oIssueInput = aCells[4];
        const code = sMat.toString(); const desc = sDesc.toString(); const stock = parseFloat(oStock?.getText?.()) || 0;
        const isGV = (code.toUpperCase().startsWith('GV') || desc.toUpperCase().includes('GV'));
        if (!oIssueInput || !oIssueInput.setEditable) return;
        if (isGV) { oIssueInput.setValue('1').setEditable(false).setValueState('None'); }
        else {
          oIssueInput.setEditable(true);
          if (!oIssueInput.data('issueLiveChangeAttached')) {
            oIssueInput.attachLiveChange(this.onIssueQtyLiveChange.bind(this));
            oIssueInput.data('issueLiveChangeAttached', true);
          }
          const val = parseFloat(oIssueInput.getValue()) || 0;
          oIssueInput.setValueState(val > stock ? 'Error' : 'None');
          if (val > stock) oIssueInput.setValueStateText('Issue Qty > Stock Qty');
        }
      });
    },

    onIssueQtyLiveChange: function (oEvent) {
      const oInput = oEvent.getSource(); const aCells = oInput.getParent()?.getCells() || [];
      const code = aCells[0]?.getText?.() || ''; const desc = aCells[1]?.getText?.() || ''; const stock = parseFloat(aCells[2]?.getText?.()) || 0;
      const isGV = code.toUpperCase().startsWith('GV') || desc.toUpperCase().includes('GV');
      if (isGV) return oInput.setValue('1').setEditable(false).setValueState('None');
      const val = parseFloat(oInput.getValue()) || 0;
      if (val > stock) { oInput.setValueState('Error').setValueStateText('Issue Qty cannot exceed Stock Qty'); }
      else { oInput.setValueState('None'); }
    },

    _validateGiftTable: function () {
      const oTable = this.byId('idGiftTable'); if (!oTable) return true; let valid = true;
      oTable.getItems().forEach(oItem => {
        const aCells = oItem.getCells(); const code = aCells[0]?.getText?.() || ''; const desc = aCells[1]?.getText?.() || '';
        const stock = parseFloat(aCells[2]?.getText?.()) || 0; const issueInput = aCells[4];
        const isGV = code.toUpperCase().startsWith('GV') || desc.toUpperCase().includes('GV');
        if (isGV) { issueInput.setValue('1').setEditable(false).setValueState('None'); }
        else {
          const issue = parseFloat(issueInput.getValue()) || 0;
          if (issue > stock) { issueInput.setValueState('Error').setValueStateText('Issue Qty cannot exceed Stock Qty'); valid = false; }
          else { issueInput.setValueState('None'); }
        }
      });
      return valid;
    },

    onSelectItem: function () {
      const oTable = this.byId('idGiftTable'); if (!oTable) return;
      const total = oTable.getSelectedItems().reduce((sum, item) => {
        const ctxVal = parseFloat(item.getBindingContext()?.getProperty('MovAvgPrice')) || 0;
        if (ctxVal) return sum + ctxVal;
        const cellVal = parseFloat(item.getCells()?.[3]?.getText?.()) || 0; return sum + cellVal;
      }, 0);
      const oTotalInput = this.byId('idTotalGiftValue'); if (oTotalInput) oTotalInput.setValue(total.toFixed(2));
      const aSelected = oTable.getSelectedItems().map(it => it.getBindingContext().getObject());
      const oGiftModel = this.getView().getModel('giftModel'); oGiftModel.setProperty('/items', aSelected);
    },

    _prepareGiftItems: function () {
  const oGiftModel = this.getView().getModel('giftModel');
  const aGiftItems = (oGiftModel && oGiftModel.getProperty('/items')) || [];
  console.log("Gift items before prepare:", aGiftItems);
  return aGiftItems.map(item => ({
    Material: item.Material || "",
    MatDescription: item.MatDescription || item.MatDes || item.Description || "",
     Quantity: (item.IssueQty || item.Quantity || '1').toString(),
    Unit: item.Unit || 'NOS',
    Value: (item.MovAvgPrice || item.Value || '0').toString(),
    Brand: item.Brand || '',
    Batch: item.Batch || '',
    Coupon: item.Coupon || item.CouponRp || '',
    Vfdat: item.Vfdat || item.ExpDate || null
  }));
},

    _createGiftVoucher: function () {
      const that = this;
      return new Promise((resolve, reject) => {
        const oModel = this.getOwnerComponent().getModel();
        const oMallModel = this.getOwnerComponent().getModel("mallModel") || this.getView().getModel("mallModel");
        if (!oMallModel) {
          console.warn("mallModel missing when creating GVR payload — creating empty fallback model");
        }
        const getVal = (id) => { const c = this.byId(id); return c && c.getValue ? c.getValue() : (this.getView().getModel('SelectedCustomer')?.getProperty('/Mobile') || ''); };
        const RandomNos = this.getOwnerComponent().getModel("globalBillModel").getData().RandomNo
        const payload = {
          GvrTyp: (this.byId('idGvrType') && this.byId('idGvrType').getSelectedKey && this.byId('idGvrType').getSelectedKey()) || 'CI',
          Werks: (oMallModel && oMallModel.getProperty("/MallPlant")) || this._selectedPlant || '',
          PlantName: (oMallModel && oMallModel.getProperty("/MallName")) || this._selectedPlant || '',
          GvrCustTyp: (this.byId('idCustType') && this.byId('idCustType').getSelectedKey && this.byId('idCustType').getSelectedKey()) || '',
          GvrEmplyIdNam: getVal('idEmpName'),
          GvrCustMoblNo: getVal('idCustomerMobile'),
          GvrCampaign: getVal("idCampaignInput"),
          GvrTotlGiftValu: getVal('idTotalGiftValue') || '0',
          GvrCseUsrNam: getVal('idCseUserName'),
          GvrCustOtp: getVal('idOtpInput'),
          GvrCmt: (this.byId('idComment') && this.byId('idComment').getValue && this.byId('idComment').getValue()) || '',
          GVRItemSet: this._prepareGiftItems(),
          GVRAttach: RandomNos,
          GVRRes: [],
        };
        console.log('Creating GVR with payload:', payload);
        oModel.create('/GVRHeaderSet', payload, {
          success: (oData, response) => {
            console.log('GVR create success:', oData);
            MessageToast.show('GVR Created: ' + (oData.GvrNo || ' (see console)'));
            resolve({ successData: oData, rawResponse: response });
          },
          error: (err) => { console.error('GVR creation failed', err); reject(err); }
        });
      });
    },

    fileuplod: async function () {
      var oThis = this;
      var token = this.getOwnerComponent().getModel().getSecurityToken()
      const globalBillModel = this.getOwnerComponent().getModel("globalBillModel")
      const CustomerBills = globalBillModel.getData().CustomerBills
      const Mobile = this.byId("idCustomerMobile").getValue()
      let requests = CustomerBills.map(async (item) => {
        return new Promise((resolve, reject) => {
          let sSlug = `${Mobile}*${item.BillNo}*${item.BillValue}*${item.no}*${item.file.name}*STANDARD*${item.SrNo}`;
            var xhr = new XMLHttpRequest();
              xhr.open(
                "POST",
                "/sap/opu/odata/sap/ZMM_GV_PROCESS_SRV/CustBillFileSet",
                true
              );
              xhr.setRequestHeader("Content-Type", item.file.type);
              xhr.setRequestHeader(
                "X-CSRF-Token",
                oThis.getOwnerComponent().getModel().getSecurityToken()
              );
              xhr.setRequestHeader("slug", sSlug);
              xhr.setRequestHeader("Cache-Control", "no-cache");
              xhr.onload = function () {
                console.log("File uploaded responce code:", xhr.status);
                resolve(xhr.status)
              };
              xhr.onerror = function () {
                console.error(
                  "Error during file upload:",
                  xhr.status,
                  xhr.responseText
                );
                reject( xhr.status)
              };
              xhr.send(item.file);
        })
      })
      return Promise.all(requests); 
    },

    onSubmit: async function () {
    var oThis = this;

    if (!this._validateGiftTable()) { 
        MessageToast.show('Please fix Gift table errors!'); 
        return; 
    }

    const sMobile = (
        this.byId('idCustomerMobile')?.getValue()?.trim() ||
        this.getView().getModel('SelectedCustomer').getProperty('/Mobile') ||
        this.getOwnerComponent().getModel('globalBillModel')?.getProperty('/CustomerMobile')
    );

    if (!sMobile) { 
        MessageToast.show('Customer mobile is required.'); 
        return; 
    }

    BusyIndicator.show(0);

    try {
        
        const createRes = await this.fileuplod().then(async () => {
            return await oThis._createGiftVoucher();
        });

        console.log("Gift items in onSubmit:", this.getView().getModel('giftModel').getProperty('/items') || []);
        console.log('GVR creation result:', createRes);
        MessageToast.show('Submission completed successfully.');
        
    } catch (err) {
        console.error('Submission error:', err);
        MessageBox.error('Error during submission. See console for details.');
    } finally {
        BusyIndicator.hide();
    }
}
,

    onAddCustomer: function () {
      this.getOwnerComponent().getRouter().navTo('MallCustomerProfile');
    },

    onAddCustomerBill: function () {
      const sUserName = this.byId('idCseUserName')?.getValue()?.trim();
      const sMobile = this.byId('idCustomerMobile')?.getValue()?.trim();
      const sCampaign = this.byId('idCampaignInput')?.getValue()?.trim();
      if (!sUserName || !sMobile || !sCampaign) {
        MessageBox.error('Please enter all required fields.');
        return;
      }
      this.getOwnerComponent().getRouter().navTo('CustomerPurchaseBillDetailsCREATEScreen', { mobileNo: sMobile });
    },
    onNavBack: function () {
      this.getOwnerComponent().getRouter().navTo('View1');
    },
    onCancel: function () {
      MessageToast.show('Cancelled');
    }
  });
}); 