import {
  Html,
  Head,
  Section,
  Text,
  Button,
  Font,
  Preview,
  Row,
  Heading,
} from 'react-email';

interface ResetPasswordEmailProps {
  username: string;
  resetUrl: string;
}

export default function ResetPasswordEmail({
  username,
  resetUrl,
}: ResetPasswordEmailProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        <title>Reset your password</title>
        <Font
          fontFamily="Roboto"
          fallbackFontFamily="Verdana"
          webFont={{
            url: 'https://fonts.gstatic.com/s/roboto/v27/KFOmCnqEu92Fr1Mu4mxKKTU1Kg.woff2',
            format: 'woff2',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>Reset your True Feedback password</Preview>
      <Section>
        <Row>
          <Heading as="h2">Hello {username},</Heading>
        </Row>
        <Row>
          <Text>
            We received a request to reset your password. Use the link below
            within the next 30 minutes:
          </Text>
        </Row>
        <Row>
          <Button
            href={resetUrl}
            style={{
              backgroundColor: '#111111',
              color: '#ffffff',
              padding: '10px 18px',
              borderRadius: '4px',
              textDecoration: 'none',
            }}
          >
            Reset password
          </Button>
        </Row>
        <Row>
          <Text>
            If you did not request a password reset, you can ignore this email.
          </Text>
        </Row>
      </Section>
    </Html>
  );
}
