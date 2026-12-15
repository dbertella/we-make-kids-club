import { google, Auth } from "googleapis";

export async function authenticate(): Promise<Auth.OAuth2Client> {
  const clientEmail = process.env.GCP_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GCP_PRIVATE_KEY;
  const projectId = process.env.GCP_PROJECT_ID;

  if (!clientEmail || !privateKey || !projectId) {
    throw new Error("Missing Google Sheets service-account configuration");
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey.replace(/\\n/g, "\n"),
    },
    projectId,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return (await auth.getClient()) as Auth.OAuth2Client;
}

export async function appendData(
  auth: Auth.OAuth2Client,
  values: (string | number)[][]
): Promise<void> {
  const spreadsheetId = import.meta.env.GOOGLE_SHEETS_ID;
  const range = import.meta.env.WRITE_GOOGLE_SHEETS_RANGE;
  if (!spreadsheetId || !range) {
    throw new Error("Missing Google Sheets spreadsheet ID or write range");
  }

  const sheets = google.sheets({ version: "v4", auth });
  const result = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption: "RAW",
    requestBody: { values },
  });
  console.log(`${result.data.updates?.updatedCells} cells updated.`);
}

export async function appendOrderRow(
  values: (string | number)[],
  orderReference: string,
): Promise<void> {
  const spreadsheetId = import.meta.env.ORDERS_GOOGLE_SHEETS_ID;
  const range = import.meta.env.ORDERS_GOOGLE_SHEETS_RANGE || "Orders!A:F";
  const sheetNameEnd = range.lastIndexOf("!");
  if (!spreadsheetId || sheetNameEnd === -1) {
    throw new Error(
      "Configure ORDERS_GOOGLE_SHEETS_ID and an Orders sheet range such as Orders!A:F",
    );
  }

  const auth = await authenticate();
  const sheets = google.sheets({ version: "v4", auth });
  const orderReferences = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${range.slice(0, sheetNameEnd)}!A:A`,
  });
  const alreadyRecorded = orderReferences.data.values?.some(
    ([reference]) => reference === orderReference,
  );
  if (alreadyRecorded) return;

  const result = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption: "RAW",
    requestBody: { values: [values] },
  });
  console.log(`Order row appended: ${result.data.updates?.updatedRange}`);
}

// async function readData(auth: Auth.OAuth2Client) {
//   const sheets = google.sheets({ version: "v4", auth });
//   const res = await sheets.spreadsheets.values.get({
//     spreadsheetId: import.meta.env.GOOGLE_SHEETS_ID as string,
//     range: import.meta.env.READ_GOOGLE_SHEETS_RANGE as string,
//   });
//   const rows = res.data.values;
//   if (!rows || rows.length === 0) {
//     console.log("No data found.");
//     return;
//   }
//   return res;
// }
