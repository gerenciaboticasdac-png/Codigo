# Generate self-signed SSL certificates for development
# Run this script as Administrator if needed

$certPath = ".\certs"
$keyPath = "$certPath\key.pem"
$certFilePath = "$certPath\cert.pem"

# Create certs directory if it doesn't exist
if (!(Test-Path $certPath)) {
    New-Item -ItemType Directory -Path $certPath -Force | Out-Null
}

# Generate self-signed certificate using .NET
$cert = New-SelfSignedCertificate -DnsName "localhost", "127.0.0.1", "192.168.99.180" -CertStoreLocation "cert:\LocalMachine\My" -NotAfter (Get-Date).AddYears(1)

# Export certificate to PFX
$pfxPath = "$certPath\temp.pfx"
$password = ConvertTo-SecureString -String "password" -Force -AsPlainText
Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $password

# Convert PFX to PEM format
$certContent = Get-PfxCertificate -FilePath $pfxPath -Password $password
$certBytes = $certContent.RawData
$certPem = [System.Convert]::ToBase64String($certBytes, [System.Base64FormattingOptions]::InsertLineBreaks)

# Write certificate to PEM file
$certPemContent = @"
-----BEGIN CERTIFICATE-----
$certPem
-----END CERTIFICATE-----
"@
$certPemContent | Out-File -FilePath $certFilePath -Encoding ASCII

# Export private key
$privateKey = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
$privateKeyBytes = $privateKey.Key.Export([System.Security.Cryptography.CngKeyBlobFormat]::Pkcs8PrivateBlob)
$privateKeyPem = [System.Convert]::ToBase64String($privateKeyBytes, [System.Base64FormattingOptions]::InsertLineBreaks)

# Write private key to PEM file
$keyPemContent = @"
-----BEGIN PRIVATE KEY-----
$privateKeyPem
-----END PRIVATE KEY-----
"@
$keyPemContent | Out-File -FilePath $keyPath -Encoding ASCII

# Clean up temporary PFX file
Remove-Item $pfxPath -Force

Write-Host "SSL certificates generated successfully!"
Write-Host "Certificate: $certFilePath"
Write-Host "Private Key: $keyPath"